import { after } from "next/server";
import { UserError } from "@/lib/server/db";
import { nudgeQueue } from "@/lib/server/eval/worker";
import { teamRoute } from "@/lib/server/http";
import { loadStudentState } from "@/lib/server/views";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const GET = teamRoute(async (_req, teamId) => {
  const state = await loadStudentState(teamId);
  if (!state) throw new UserError("This team is no longer registered.", 401);
  after(nudgeQueue);
  return state;
});
