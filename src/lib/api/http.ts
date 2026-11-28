import "server-only";
import type { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { ZodError, type z } from "zod";
import { db } from "@/lib/db";
import { users, type Role } from "@/lib/db/schema";
import type { CurrentUser } from "@/lib/auth/dal";
import { verifySession } from "@/lib/auth/session";

/* Helpers for the mobile REST API (/api/v1): bearer auth, JSON, errors, CORS. */

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
  }
}

export const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Max-Age": "86400",
};

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { ...CORS_HEADERS, "Cache-Control": "no-store" } });
}

/** Resolve the bearer token to an active user with one of the given roles. */
export async function authed<R extends Role>(req: NextRequest, ...roles: R[]): Promise<CurrentUser & { role: R }> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : null;
  const session = await verifySession(token);
  if (!session) throw new ApiError(401, "Your session has expired. Please sign in again.");
  const [u] = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, title: users.title, status: users.status })
    .from(users)
    .where(eq(users.id, session.sub))
    .limit(1);
  if (!u || u.status !== "active") throw new ApiError(401, "This account is no longer active.");
  if (roles.length && !roles.includes(u.role as R)) throw new ApiError(403, "You don't have access to this.");
  return { id: u.id, name: u.name, email: u.email, role: u.role as R, title: u.title };
}

export async function readBody<S extends z.ZodType>(req: NextRequest, schema: S): Promise<z.infer<S>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new ApiError(400, "Expected a JSON body.");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw zodToApi(parsed.error);
  return parsed.data;
}

function zodToApi(error: ZodError) {
  const fieldErrors: Record<string, string[]> = {};
  for (const i of error.issues) (fieldErrors[i.path.join(".") || "_"] ??= []).push(i.message);
  return new ApiError(400, error.issues[0]?.message ?? "Invalid request.", fieldErrors);
}

type Ctx<P> = { params: Promise<P> };

/** Wrap a handler: JSON out, typed errors to status codes, no stack traces leaked. */
export function handler<P = Record<string, never>>(fn: (req: NextRequest, params: P) => Promise<unknown>) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    try {
      const params = ctx?.params ? await ctx.params : ({} as P);
      const out = await fn(req, params);
      return json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof ApiError) return json({ error: e.message, fieldErrors: e.fieldErrors }, e.status);
      if (e instanceof ZodError) {
        const err = zodToApi(e);
        return json({ error: err.message, fieldErrors: err.fieldErrors }, 400);
      }
      console.error("[api]", req.method, req.nextUrl.pathname, e);
      const message = e instanceof Error && /not allowed|access/i.test(e.message) ? e.message : "Something went wrong. Please try again.";
      return json({ error: message }, /not allowed|access/i.test(message) ? 403 : 500);
    }
  };
}
