import { z } from "zod";
import { ADAPTIVE_EVENT_CODE } from "@/lib/content";
import { activeSession, db, must, ping, UserError } from "@/lib/server/db";
import { adminRoute } from "@/lib/server/http";

const clock = z.enum(["start_competition", "pause", "resume", "start_round", "end_round", "add_time", "finish"]);
const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("clock"), command: clock, round: z.number().int().min(1).max(5).optional(), seconds: z.number().int().min(30).max(1800).optional() }),
  z.object({ action: z.literal("registration"), open: z.boolean() }),
  z.object({ action: z.literal("allow_solo"), allow: z.boolean() }),
  z.object({ action: z.literal("reveal_event"), eventId: z.string().uuid() }),
  z.object({ action: z.literal("reveal_adaptive") }),
  z.object({ action: z.literal("custom_event"), title: z.string().trim().min(5).max(120), scenario: z.string().trim().min(20).max(800), options: z.array(z.string().trim().min(3).max(200)).min(2).max(6) }),
  z.object({ action: z.literal("reveal_winners"), force: z.boolean().default(false) }),
  z.object({ action: z.literal("hide_winners") }),
  z.object({ action: z.literal("new_session"), confirm: z.literal("NEW") }),
]);

export const POST = adminRoute(async (req, admin) => {
  const input = body.parse(await req.json());
  const session = await activeSession();
  const update = async (values: Record<string, unknown>) => must(await db().from("workshop_sessions").update(values).eq("id", session.id));
  const revealEvent = async (eventId: string) => {
    const round = must(await db().from("rounds").select("id, event_id").eq("session_id", session.id).eq("number", 4).single());
    const used = await db().from("team_submissions").select("id", { count: "exact", head: true }).eq("round_id", round.id);
    if ((used.count ?? 0) > 0 && round.event_id !== eventId)
      throw new UserError("Teams have already answered the current challenge, so it cannot be changed.", 409);
    must(await db().from("rounds").update({ event_id: eventId }).eq("id", round.id));
  };

  switch (input.action) {
    case "clock":
      must(await db().rpc("control_competition", { p_action: input.command, p_round: input.round ?? null, p_seconds: input.seconds ?? null }));
      break;
    case "registration":
      await update({ registration_open: input.open });
      break;
    case "allow_solo":
      await update({ allow_solo_teams: input.allow });
      break;
    case "reveal_event":
      await revealEvent(input.eventId);
      break;
    case "reveal_adaptive": {
      const adaptive = must(
        await db()
          .from("surprise_events")
          .upsert(
            {
              code: ADAPTIVE_EVENT_CODE,
              title: "Adaptive choice-based challenge (random per team)",
              scenario: "Each team automatically receives a random surprise challenge tailored to their Round 1–3 decisions.",
              response_options: [],
              sort_order: 0,
            },
            { onConflict: "code" },
          )
          .select("id")
          .single(),
      );
      await revealEvent(adaptive.id);
      break;
    }
    case "custom_event": {
      const event = must(
        await db()
          .from("surprise_events")
          .insert({ code: `C${Date.now()}`, title: input.title, scenario: input.scenario, response_options: input.options })
          .select("id")
          .single(),
      );
      await revealEvent(event.id);
      break;
    }
    case "reveal_winners": {
      const unfinished = must(
        await db()
          .from("evaluation_jobs")
          .select("id, team_submissions!inner(teams!inner(session_id, is_active))")
          .in("status", ["pending", "processing", "failed", "needs_review"])
          .eq("team_submissions.teams.session_id", session.id)
          .eq("team_submissions.teams.is_active", true),
      );
      if (unfinished.length && !input.force)
        throw new UserError(`${unfinished.length} evaluation(s) are unfinished or need review. Rankings may change.`, 428);
      await update({ winners_revealed_at: new Date().toISOString() });
      break;
    }
    case "hide_winners":
      await update({ winners_revealed_at: null });
      break;
    case "new_session":
      must(await db().rpc("create_workshop_session"));
      break;
  }
  must(await db().from("game_events").insert({ session_id: session.id, type: `admin_${input.action}`, detail: input, actor: admin }));
  await ping();
});
