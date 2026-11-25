import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { students } from "@/lib/db/schema";
import type { CurrentUser } from "./dal";

/** Admins can act on any student; mentors only on students assigned to them. */
export async function canActOnStudent(user: CurrentUser, studentId: string) {
  if (user.role === "admin") return true;
  if (user.role !== "mentor") return false;
  const [s] = await db.select({ mentorId: students.mentorId }).from(students).where(eq(students.id, studentId)).limit(1);
  return !!s && s.mentorId === user.id;
}

export async function assertCanActOnStudent(user: CurrentUser, studentId: string) {
  if (!(await canActOnStudent(user, studentId))) throw new Error("You don't have access to this student.");
}
