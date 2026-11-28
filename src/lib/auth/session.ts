import { SignJWT, jwtVerify } from "jose";
import type { Role } from "@/lib/db/schema/users";

/* Stateless session: a signed JWT in an HttpOnly cookie.
   Safe to import from proxy.ts (no DB, no next/headers). */

export const SESSION_COOKIE = "pw_session";
export const SESSION_TTL_SEC = 60 * 60 * 24 * 14; // 14 days

export type SessionPayload = { sub: string; role: Role; name: string };

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET must be set (≥16 chars) in production.");
    }
    return new TextEncoder().encode("dev-only-insecure-session-secret-please-set-env");
  }
  return new TextEncoder().encode(secret);
}

/** Mobile apps keep users signed in longer than the web console. */
export const MOBILE_TOKEN_TTL_SEC = 60 * 60 * 24 * 60; // 60 days

export async function signSession(payload: SessionPayload, ttlSec = SESSION_TTL_SEC) {
  return new SignJWT({ role: payload.role, name: payload.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${ttlSec}s`)
    .sign(secretKey());
}

export async function verifySession(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (!payload.sub || typeof payload.role !== "string") return null;
    return { sub: payload.sub, role: payload.role as Role, name: String(payload.name ?? "") };
  } catch {
    return null;
  }
}

/** The web console is admin-only; students and mentors use the mobile app. */
export const ROLE_HOME: Record<Role, string> = {
  admin: "/admin",
  mentor: "/get-the-app",
  student: "/get-the-app",
};
