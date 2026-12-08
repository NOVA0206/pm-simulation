import { z } from "zod";
import { roundDef } from "@/lib/rounds";
import { db, must, ping, UserError } from "@/lib/server/db";
import { adminRoute } from "@/lib/server/http";

const reason = z.string().trim().min(5, "reason").max(500);
const body = z.discriminatedUnion("type", [
  z.object({ type: z.literal("override"), submissionId: z.string().uuid(), score: z.number().int().nullable(), reason }),
  // Presentation rubric: defending decisions (0-3) and answering questions (0-2).
  z.object({ type: z.literal("presentation"), teamId: z.string().uuid(), defence: z.number().int().min(0).max(3), answers: z.number().int().min(0).max(2), reason }),
]);

export const POST = adminRoute(async (req, admin) => {
  const parsed = body.safeParse(await req.json());
  if (!parsed.success) throw new UserError("Check the score and give a reason of at least 5 characters.");
  const input = parsed.data;
  if (input.type === "override") {
    const sub = must(await db().from("team_submissions").select("round_number").eq("id", input.submissionId).single());
    must(
      await db().rpc("set_score_override", {
        p_submission: input.submissionId,
        p_score: input.score,
        p_reason: input.reason,
        p_actor: admin,
        p_max: roundDef(sub.round_number).maxPoints,
      }),
    );
  } else {
    must(
      await db().rpc("set_presentation_score", {
        p_team: input.teamId,
        p_score: input.defence + input.answers,
        p_reason: `Defence ${input.defence}/3, Q&A ${input.answers}/2. ${input.reason}`,
        p_actor: admin,
      }),
    );
  }
  await ping();
});
