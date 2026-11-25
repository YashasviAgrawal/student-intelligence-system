import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users, type Role } from "@/lib/db/schema";
import { ROLE_HOME, SESSION_COOKIE, SESSION_TTL_SEC, signSession, verifySession } from "./session";

/* Data Access Layer: the only place that turns a cookie into a user.
   Every page and Server Action authorises through here. */

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  title: string | null;
};

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const jar = await cookies();
  const session = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const [user] = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, title: users.title, status: users.status })
    .from(users)
    .where(eq(users.id, session.sub))
    .limit(1);
  if (!user || user.status !== "active") return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role, title: user.title };
});

/** Require a signed-in user, optionally with one of the given roles. */
export async function requireUser<R extends Role>(...roles: R[]): Promise<CurrentUser & { role: R }> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (roles.length && !roles.includes(user.role as R)) redirect(ROLE_HOME[user.role]);
  return user as CurrentUser & { role: R };
}

export async function startSession(user: { id: string; role: Role; name: string }) {
  const token = await signSession({ sub: user.id, role: user.role, name: user.name });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SEC,
  });
}

export async function endSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}
