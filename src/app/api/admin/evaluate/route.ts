import { z } from "zod";
import { activeSession, db, must } from "@/lib/server/db";
import { runEvaluations } from "@/lib/server/eval/worker";
import { adminRoute } from "@/lib/server/http";

export const maxDuration = 60;

const body = z.object({
  action: z.enum(["run", "retry_failed", "reevaluate"]),
  submissionId: z.string().uuid().optional(),
});

export const POST = adminRoute(async (req) => {
  const input = body.parse(await req.json());
  const session = await activeSession();
  let requeued = 0;
  if (input.action === "retry_failed") requeued = must(await db().rpc("requeue_evaluations", { p_session: session.id }));
  if (input.action === "reevaluate" && input.submissionId)
    requeued = must(await db().rpc("requeue_evaluations", { p_session: session.id, p_submission: input.submissionId }));
  return { requeued, processed: await runEvaluations(40_000) };
});
