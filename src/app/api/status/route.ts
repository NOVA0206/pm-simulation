import { activeSession } from "@/lib/server/db";
import { route } from "@/lib/server/http";

export const dynamic = "force-dynamic";

// Public: registration state only.
export const GET = route(async () => {
  const s = await activeSession();
  return { registrationOpen: s.registration_open, allowSolo: s.allow_solo_teams };
});
