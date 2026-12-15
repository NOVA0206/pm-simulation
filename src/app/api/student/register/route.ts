import { z } from "zod";
import { isTopicId } from "@/lib/content";
import { newAccessCode, newToken, setTeamCookie, sha256 } from "@/lib/server/auth";
import { db, must, ping, UserError } from "@/lib/server/db";
import { route } from "@/lib/server/http";

const clean = (s: string) => s.trim().replace(/\s+/g, " ");
const body = z.object({
  teamName: z.string(),
  topic: z.string(),
  members: z.array(z.string()).max(3),
});

export const POST = route(async (req) => {
  const input = body.parse(await req.json());
  const name = clean(input.teamName);
  const members = input.members.map(clean).filter(Boolean);
  if (!isTopicId(input.topic)) throw new UserError("Please choose one of the 7 product industries.");
  if (name.length < 2 || name.length > 40) throw new UserError("Team name must be 2 to 40 characters.");
  if (members.some((m) => m.length < 2 || m.length > 60)) throw new UserError("Each member name must be 2 to 60 characters.");
  if (new Set(members.map((m) => m.toLowerCase())).size !== members.length) throw new UserError("Member names must be different.");

  const token = newToken();
  must(
    await db().rpc("register_team", {
      p_name: name,
      p_name_key: name.toLowerCase(),
      p_code: newAccessCode(),
      p_members: members,
      p_token_hash: sha256(token),
      p_topic: input.topic,
    }),
  );
  await setTeamCookie(token);
  await ping();
});
