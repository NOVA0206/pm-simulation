import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}`);
  return v;
}

/** Service-role client. Server only. */
export function db(): SupabaseClient {
  client ??= createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
    // Next.js caches fetch by default in some contexts; live competition data must never be cached.
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
  return client;
}

export class UserError extends Error {
  constructor(message: string, public status = 400, public fields?: Record<string, string>) {
    super(message);
  }
}

/** Unwraps a Supabase result, turning 'CM:' database errors into safe user messages. */
export function must<T>(res: { data: T; error: { message: string; code?: string } | null }): NonNullable<T> {
  if (res.error) {
    if (res.error.message.startsWith("CM:")) throw new UserError(res.error.message.slice(3), 409);
    throw new Error(`Database error: ${res.error.message}`);
  }
  return res.data as NonNullable<T>;
}

export async function activeSession() {
  let session = must(
    await db().from("workshop_sessions").select("*").eq("is_active", true).maybeSingle(),
  );
  if (!session) {
    // Self-heal if no active session exists yet (e.g. fresh DB or manually cleared table).
    must(await db().rpc("create_workshop_session"));
    session = must(await db().from("workshop_sessions").select("*").eq("is_active", true).single());
  }

  // Self-heal if any of the 5 rounds are missing for the active session.
  const existingRounds = must(await db().from("rounds").select("number").eq("session_id", session.id));
  if (existingRounds.length < 5) {
    const have = new Set(existingRounds.map((r: { number: number }) => r.number));
    const missing = [1, 2, 3, 4, 5]
      .filter((n) => !have.has(n))
      .map((number) => ({ session_id: session.id, number }));
    if (missing.length) {
      must(await db().from("rounds").upsert(missing, { onConflict: "session_id,number", ignoreDuplicates: true }));
    }
  }

  return session;
}

/** Tells open pages to refetch. Carries no data, and polling covers any missed message. */
export async function ping(): Promise<void> {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/realtime/v1/api/broadcast`, {
      method: "POST",
      headers: { apikey: key!, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [{ topic: "campusmate", event: "ping", payload: {} }] }),
      signal: AbortSignal.timeout(2000),
    });
  } catch {
    // Non-essential.
  }
}
