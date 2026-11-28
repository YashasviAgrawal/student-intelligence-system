import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { ApiError, handler, readBody } from "@/lib/api/http";
import { verifyPassword } from "@/lib/auth/password";
import { MOBILE_TOKEN_TTL_SEC, signSession } from "@/lib/auth/session";
import type { LoginResponse } from "@/lib/api/contracts";

const Body = z.object({ email: z.email("Enter a valid email").transform((v) => v.trim().toLowerCase()), password: z.string().min(1, "Enter your password") });

/** Mobile sign-in for students and mentors → bearer token. */
export const POST = handler(async (req): Promise<LoginResponse> => {
  const { email, password } = await readBody(req, Body);
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const ok = user && user.status === "active" && (await verifyPassword(password, user.passwordHash));
  if (!ok) throw new ApiError(401, "That email and password don't match. Try again.");
  if (user.role === "admin") throw new ApiError(403, "Admins use the web console. Students and mentors sign in here.");
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  const token = await signSession({ sub: user.id, role: user.role, name: user.name }, MOBILE_TOKEN_TTL_SEC);
  return {
    token,
    expiresAt: new Date(Date.now() + MOBILE_TOKEN_TTL_SEC * 1000).toISOString(),
    user: { id: user.id, name: user.name, email: user.email, role: user.role, title: user.title },
  };
});
