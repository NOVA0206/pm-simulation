import { db, must, ping, UserError } from "@/lib/server/db";
import { teamRoute } from "@/lib/server/http";
import { loadStudentState } from "@/lib/server/views";

export const POST = teamRoute(async (_req, teamId) => {
  const state = await loadStudentState(teamId);
  if (!state || state.competition.status !== "running") throw new UserError("The instructor has not opened the competition yet.", 409);
  must(await db().from("teams").update({ started_at: new Date().toISOString() }).eq("id", teamId).is("started_at", null));
  await ping();
});
