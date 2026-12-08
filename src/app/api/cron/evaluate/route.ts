import { UserError } from "@/lib/server/db";
import { runEvaluations } from "@/lib/server/eval/worker";
import { route } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Optional external trigger (Vercel Cron or any uptime pinger).
export const GET = route(async (req) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) throw new UserError("Not allowed.", 401);
  return { processed: await runEvaluations(45_000) };
});
