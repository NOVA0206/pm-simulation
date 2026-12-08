import "server-only";
import crypto from "crypto";
import { cookies } from "next/headers";
import { db, must, requireEnv } from "./db";
import { verifyPassword } from "./password";

const TEAM_COOKIE = "cm_team";
const ADMIN_COOKIE = "cm_admin";
const ADMIN_HOURS = 12;

const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
export const newToken = () => crypto.randomBytes(32).toString("base64url");

export function newAccessCode(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no look-alike characters
  return Array.from({ length: 8 }, () => alphabet[crypto.randomInt(alphabet.length)]).join("");
}

export async function setTeamCookie(token: string) {
  (await cookies()).set(TEAM_COOKIE, token, { ...cookieBase, sameSite: "lax", maxAge: 60 * 60 * 24 });
}

export async function clearTeamCookie() {
  (await cookies()).delete(TEAM_COOKIE);
}

/** The team behind this browser, or null. */
export async function currentTeamId(): Promise<string | null> {
  const token = (await cookies()).get(TEAM_COOKIE)?.value;
  if (!token) return null;
  const row = must(
    await db()
      .from("team_access_sessions")
      .select("team_id")
      .eq("token_hash", sha256(token))
      .gt("expires_at", new Date().toISOString())
      .limit(1),
  );
  return row[0]?.team_id ?? null;
}

// Admin sessions are signed cookies. Changing the password invalidates them all.
function sign(value: string): string {
  const key = `${requireEnv("SUPABASE_SERVICE_ROLE_KEY")}|${requireEnv("ADMIN_PASSWORD_HASH")}`;
  return crypto.createHmac("sha256", key).update(value).digest("base64url");
}

const safeEqual = (a: string, b: string) =>
  a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function checkAdminCredentials(email: string, password: string): boolean {
  const emailOk = email.trim().toLowerCase() === requireEnv("ADMIN_EMAIL").trim().toLowerCase();
  const passwordOk = verifyPassword(password, requireEnv("ADMIN_PASSWORD_HASH"));
  return emailOk && passwordOk;
}

export async function setAdminCookie() {
  const email = requireEnv("ADMIN_EMAIL").trim().toLowerCase();
  const payload = Buffer.from(JSON.stringify({ email, exp: Date.now() + ADMIN_HOURS * 3600_000 })).toString("base64url");
  (await cookies()).set(ADMIN_COOKIE, `${payload}.${sign(payload)}`, {
    ...cookieBase,
    sameSite: "strict",
    maxAge: ADMIN_HOURS * 3600,
  });
}

export async function clearAdminCookie() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function currentAdmin(): Promise<string | null> {
  const raw = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!raw) return null;
  const [payload, signature] = raw.split(".");
  if (!payload || !signature || !safeEqual(signature, sign(payload))) return null;
  const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as { email: string; exp: number };
  if (data.exp < Date.now() || data.email !== requireEnv("ADMIN_EMAIL").trim().toLowerCase()) return null;
  return data.email;
}
