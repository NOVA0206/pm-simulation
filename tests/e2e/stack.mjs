// Local stand-in for the hosted services: real Postgres + PostgREST (what Supabase serves)
// running the real migrations, a fake Groq, and the production Next.js build.
import { execFileSync, spawn } from "node:child_process";
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PORT = { app: 55700, supabase: 55701, rest: 55702, groq: 55703 };
const NET = "cm-e2e";
const DB = "cm-e2e-db";
const REST = "cm-e2e-rest";
export const APP = `http://localhost:${PORT.app}`;
export const SUPABASE = `http://127.0.0.1:${PORT.supabase}`;
export const ADMIN = { email: "instructor@example.test", password: "rehearsal-password-1" };

const JWT_SECRET = "e2e-only-secret-e2e-only-secret-123456";
const jwt = (role) => {
  const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const body = `${b({ alg: "HS256", typ: "JWT" })}.${b({ role, exp: 4102444800 })}`;
  return `${body}.${crypto.createHmac("sha256", JWT_SECRET).update(body).digest("base64url")}`;
};
export const KEYS = { anon: jwt("anon"), service: jwt("service_role") };

const docker = (args, input) => execFileSync("docker", args, { input, stdio: ["pipe", "pipe", "pipe"] }).toString();
export const sql = (query) => docker(["exec", "-i", DB, "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-tA"], query).trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function until(fn, label, tries = 120) {
  for (let i = 0; i < tries; i++) {
    try {
      if (await fn()) return;
    } catch {}
    await sleep(500);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

/** mode: ok | down | ratelimit | garbage */
export const groq = { mode: "ok", calls: 0, lastRequest: null };

function fakeGroq(req, res) {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    groq.calls++;
    const body = JSON.parse(raw);
    groq.lastRequest = body;
    if (groq.mode === "down") return res.writeHead(503).end("unavailable");
    if (groq.mode === "ratelimit") return res.writeHead(429, { "retry-after": "5" }).end("slow down");
    const names = body.response_format.json_schema.schema.properties.criteria.items.properties.name.enum;
    const submission = body.messages[1].content.split('name="current_submission"')[1];
    const quality = Number(/QUALITY-(\d)/.exec(submission)?.[1] ?? 3);
    const content =
      groq.mode === "garbage"
        ? '{"total_score": 100}'
        : JSON.stringify({
            total_score: quality * names.length,
            maximum_score: names.length * 5,
            criteria: names.map((name) => ({ name, score: quality, maximum: 5, reason: "Stand-in evaluator reason." })),
            strengths: ["Connected the choice to a student need."],
            improvements: ["Compare the alternatives more directly."],
            reasoning_summary: "Stand-in evaluation used for testing; not a real model judgement.",
            needs_manual_review: false,
          });
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ choices: [{ message: { content } }] }));
  });
}

/** supabase-js talks to /rest/v1; PostgREST serves at /. Realtime is not emulated (polling covers it). */
function gateway(req, res) {
  if (req.url.startsWith("/realtime/")) return res.writeHead(202).end();
  const upstream = http.request(
    { host: "127.0.0.1", port: PORT.rest, method: req.method, path: req.url.replace(/^\/rest\/v1/, ""), headers: req.headers },
    (r) => {
      res.writeHead(r.statusCode, r.headers);
      r.pipe(res);
    },
  );
  upstream.on("error", () => res.writeHead(502).end());
  req.pipe(upstream);
}

export function teardown() {
  for (const c of [REST, DB]) {
    try {
      docker(["rm", "-f", c]);
    } catch {}
  }
  try {
    docker(["network", "rm", NET]);
  } catch {}
}

export async function startStack({ rpm = 2000, build = true } = {}) {
  teardown();
  docker(["network", "create", NET]);
  docker(["run", "-d", "--name", DB, "--network", NET, "-e", "POSTGRES_PASSWORD=pw", "postgres:16-alpine"]);
  await until(() => docker(["exec", DB, "pg_isready", "-h", "127.0.0.1", "-U", "postgres"]), "Postgres");

  // Mirror Supabase's roles, including its permissive default grants, so the security migration is truly tested.
  sql(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
       create role authenticator login password 'pw' noinherit; grant anon, authenticated, service_role to authenticator;
       grant usage on schema public to anon, authenticated, service_role;
       alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
       alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
  for (const f of ["migrations/001_schema.sql", "migrations/002_functions.sql", "migrations/003_security.sql", "seed.sql"]) {
    sql(readFileSync(path.join(root, "supabase", f), "utf8"));
  }

  docker([
    "run", "-d", "--name", REST, "--network", NET, "-p", `${PORT.rest}:3000`,
    "-e", `PGRST_DB_URI=postgres://authenticator:pw@${DB}:5432/postgres`,
    "-e", "PGRST_DB_SCHEMAS=public", "-e", "PGRST_DB_ANON_ROLE=anon", "-e", `PGRST_JWT_SECRET=${JWT_SECRET}`,
    "postgrest/postgrest:v12.2.3",
  ]);
  const servers = [http.createServer(gateway).listen(PORT.supabase), http.createServer(fakeGroq).listen(PORT.groq)];
  await until(async () => (await fetch(`http://127.0.0.1:${PORT.rest}/`)).ok, "PostgREST");

  const salt = crypto.randomBytes(16);
  const env = {
    ...process.env,
    NEXT_TELEMETRY_DISABLED: "1",
    NEXT_PUBLIC_SUPABASE_URL: SUPABASE,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: KEYS.anon,
    SUPABASE_SERVICE_ROLE_KEY: KEYS.service,
    ADMIN_EMAIL: ADMIN.email,
    ADMIN_PASSWORD_HASH: `scrypt:${salt.toString("hex")}:${crypto.scryptSync(ADMIN.password, salt, 64).toString("hex")}`,
    GROQ_API_KEY: "fake-key",
    GROQ_MODEL: "openai/gpt-oss-120b",
    GROQ_BASE_URL: `http://127.0.0.1:${PORT.groq}/openai/v1`,
    EVAL_REQUESTS_PER_MINUTE: String(rpm),
    EVAL_CONCURRENCY: "8",
  };
  const next = path.join(root, "node_modules/next/dist/bin/next");
  if (build) execFileSync(process.execPath, [next, "build"], { cwd: root, env, stdio: "inherit" });
  const app = spawn(process.execPath, [next, "start", "-p", String(PORT.app)], { cwd: root, env, stdio: ["ignore", "ignore", "inherit"] });
  await until(async () => (await fetch(`${APP}/api/status`)).ok, "the app");

  return {
    stop() {
      app.kill();
      servers.forEach((s) => s.close());
      teardown();
    },
  };
}
