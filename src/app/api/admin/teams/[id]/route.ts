import { z } from "zod";
import { activeSession, db, must, ping, UserError } from "@/lib/server/db";
import { adminRoute } from "@/lib/server/http";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function findTeam(id: string) {
  if (!z.string().uuid().safeParse(id).success) throw new UserError("Team not found.", 404);
  const session = await activeSession();
  const team = must(
    await db().from("teams").select("*, team_members(position, name), team_scores(*)").eq("id", id).eq("session_id", session.id).eq("is_active", true).limit(1),
  )[0];
  if (!team) throw new UserError("Team not found.", 404);
  return { session, team };
}

export const GET = adminRoute<Ctx>(async (_req, _admin, ctx) => {
  const { id } = await ctx.params;
  const { team } = await findTeam(id);
  const [submissions, audit, events] = await Promise.all([
    db()
      .from("team_submissions")
      .select("*, evaluation_jobs(status, attempts, last_error), ai_evaluations(*)")
      .eq("team_id", id)
      .order("round_number")
      .then(must),
    db().from("score_audit_logs").select("*").eq("team_id", id).order("created_at", { ascending: false }).then(must),
    db().from("game_events").select("*").eq("team_id", id).order("created_at", { ascending: false }).then(must),
  ]);
  return { team, submissions, audit, events };
});

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("edit"), name: z.string().trim().min(2).max(40), members: z.array(z.string().trim().min(2).max(60)).min(1).max(3) }),
  z.object({ action: z.literal("remove") }),
  z.object({ action: z.literal("shortlist"), value: z.boolean() }),
  z.object({ action: z.literal("allow_late"), round: z.number().int().min(1).max(5) }),
]);

export const POST = adminRoute<Ctx>(async (req, admin, ctx) => {
  const { id } = await ctx.params;
  const { session, team } = await findTeam(id);
  const input = body.parse(await req.json());
  const update = (values: Record<string, unknown>) => db().from("teams").update(values).eq("id", id);

  if (input.action === "edit") {
    const res = await update({ name: input.name, name_key: input.name.toLowerCase() });
    if (res.error?.code === "23505") throw new UserError("That team name is already taken.", 409);
    must(res);
    must(await db().from("team_members").delete().eq("team_id", id));
    must(await db().from("team_members").insert(input.members.map((name, i) => ({ team_id: id, position: i + 1, name }))));
  } else if (input.action === "remove") {
    // Soft delete keeps the audit trail and frees the team name.
    must(await update({ is_active: false }));
  } else if (input.action === "shortlist") {
    must(await update({ shortlisted: input.value }));
  } else {
    const done = must(await db().from("team_submissions").select("id").eq("team_id", id).eq("round_number", input.round));
    if (done.length) throw new UserError("This team already submitted that round.", 409);
    if (!team.started_at) must(await update({ started_at: new Date().toISOString() }));
    const rounds = must(await db().from("rounds").select("id, number, status, event_id, late_team_ids").eq("session_id", session.id));
    const round = rounds.find((r) => r.number === input.round)!;
    if (round.status === "pending") throw new UserError("That round has not started yet.", 409);
    if (input.round === 4 && !round.event_id) throw new UserError("No challenge was revealed for Round 4.", 409);
    // One late window at a time per team, so the student sees an unambiguous screen.
    for (const r of rounds) {
      const others = (r.late_team_ids as string[]).filter((t) => t !== id);
      must(await db().from("rounds").update({ late_team_ids: r.id === round.id ? [...others, id] : others }).eq("id", r.id));
    }
  }
  must(await db().from("game_events").insert({ session_id: session.id, team_id: id, type: `admin_team_${input.action}`, detail: input, actor: admin }));
  await ping();
});
