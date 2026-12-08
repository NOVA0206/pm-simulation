import { z } from "zod";
import { checkAdminCredentials, setAdminCookie, sha256 } from "@/lib/server/auth";
import { db, must, UserError } from "@/lib/server/db";
import { route } from "@/lib/server/http";

const body = z.object({ email: z.string().max(200), password: z.string().max(200) });

export const POST = route(async (req) => {
  const { email, password } = body.parse(await req.json());
  const ip = sha256(req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local").slice(0, 16);
  const since = new Date(Date.now() - 15 * 60_000).toISOString();
  const failures = await db()
    .from("game_events")
    .select("id", { count: "exact", head: true })
    .eq("type", "admin_login_failed")
    .eq("actor", ip)
    .gt("created_at", since);
  if ((failures.count ?? 0) >= 10) throw new UserError("Too many attempts. Wait 15 minutes.", 429);

  if (!checkAdminCredentials(email, password)) {
    must(await db().from("game_events").insert({ type: "admin_login_failed", actor: ip }));
    throw new UserError("Wrong email or password.", 401);
  }
  must(await db().from("admin_users").upsert({ email: email.trim().toLowerCase(), last_login_at: new Date().toISOString() }, { onConflict: "email" }));
  await setAdminCookie();
});
