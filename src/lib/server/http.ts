import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { currentAdmin, currentTeamId } from "./auth";
import { UserError } from "./db";

const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Blocks cross-site form posts: a browser's Origin must match the host it is calling. */
function checkOrigin(req: Request) {
  if (req.method === "GET") return;
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (origin && new URL(origin).host !== host) throw new UserError("Cross-site request blocked.", 403);
}

type Ctx = { params: Promise<Record<string, string>> };

export function route<C extends Ctx = Ctx>(handler: (req: Request, ctx: C) => Promise<unknown>) {
  return async (req: Request, ctx: C) => {
    try {
      checkOrigin(req);
      const result = await handler(req, ctx);
      return result instanceof Response ? result : json(result ?? { ok: true });
    } catch (err) {
      if (err instanceof UserError) return json({ error: err.message, fields: err.fields }, err.status);
      if (err instanceof ZodError || err instanceof SyntaxError) return json({ error: "Invalid request." }, 400);
      console.error(err);
      return json({ error: "Something went wrong. Please try again." }, 500);
    }
  };
}

export const adminRoute = <C extends Ctx = Ctx>(handler: (req: Request, admin: string, ctx: C) => Promise<unknown>) =>
  route<C>(async (req, ctx) => {
    const admin = await currentAdmin();
    if (!admin) throw new UserError("Admin sign-in required.", 401);
    return handler(req, admin, ctx);
  });

export const teamRoute = (handler: (req: Request, teamId: string) => Promise<unknown>) =>
  route(async (req) => {
    const teamId = await currentTeamId();
    if (!teamId) throw new UserError("Your team session has ended. Rejoin with your access code.", 401);
    return handler(req, teamId);
  });
