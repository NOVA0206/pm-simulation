import { z } from "zod";
import { newToken, setTeamCookie, sha256 } from "@/lib/server/auth";
import { activeSession, db, must, UserError } from "@/lib/server/db";
import { route } from "@/lib/server/http";

const body = z.object({ code: z.string().max(20) });

export const POST = route(async (req) => {
  const code = body.parse(await req.json()).code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const session = await activeSession();
  const team = must(
    await db().from("teams").select("id").eq("session_id", session.id).eq("access_code", code).eq("is_active", true).limit(1),
  )[0];
  if (!team) throw new UserError("That access code was not found.", 404);
  const token = newToken();
  must(await db().from("team_access_sessions").insert({ team_id: team.id, token_hash: sha256(token) }));
  await setTeamCookie(token);
});
