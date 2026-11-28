"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { endSession, startSession } from "@/lib/auth/dal";
import { verifyPassword } from "@/lib/auth/password";
import { ROLE_HOME } from "@/lib/auth/session";

export type LoginState = { error?: string; email?: string } | undefined;

const LoginSchema = z.object({
  email: z.email("Enter a valid email address").transform((v) => v.trim().toLowerCase()),
  password: z.string().min(1, "Enter your password"),
  next: z.string().optional(),
});

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = LoginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message, email: String(formData.get("email") ?? "") };
  }
  const { email, password, next } = parsed.data;

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const ok = user && user.status === "active" && (await verifyPassword(password, user.passwordHash));
  if (!ok) return { error: "That email and password don't match. Try again.", email };
  if (user.role !== "admin") {
    return { error: "Students and mentors use the Pathwise mobile app. This web console is for school admins.", email };
  }

  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await startSession({ id: user.id, role: user.role, name: user.name });

  const home = ROLE_HOME[user.role];
  const safeNext = next && next.startsWith(home) && !next.startsWith("//") ? next : home;
  redirect(safeNext);
}

export async function logoutAction() {
  await endSession();
  redirect("/login");
}
