"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { studentSubjects, students, subjects, users } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/dal";
import { hashPassword, tempPassword } from "@/lib/auth/password";
import { formObject, zodFail, type ActionState } from "@/lib/action-state";

const optionalText = (max = 120) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

const NewStudentSchema = z.object({
  name: z.string().trim().min(2, "Enter the student's full name").max(80),
  email: z.email("Enter a valid email").transform((v) => v.trim().toLowerCase()),
  phone: optionalText(20),
  school: optionalText(),
  section: optionalText(20),
  mentorId: optionalText(40),
});

async function emailTaken(email: string) {
  const [u] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  return !!u;
}

export async function createStudentAction(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser("admin");
  const parsed = NewStudentSchema.safeParse(formObject(formData));
  if (!parsed.success) return zodFail(parsed.error);
  const v = parsed.data;
  if (await emailTaken(v.email)) return { ok: false, error: "An account with this email already exists.", fieldErrors: { email: ["Already in use"] } };

  const password = tempPassword();
  const [user] = await db
    .insert(users)
    .values({ name: v.name, email: v.email, phone: v.phone, role: "student", passwordHash: await hashPassword(password) })
    .returning();
  const [student] = await db
    .insert(students)
    .values({ userId: user.id, mentorId: v.mentorId, school: v.school, section: v.section })
    .returning();
  const subs = await db.select({ id: subjects.id }).from(subjects);
  if (subs.length) await db.insert(studentSubjects).values(subs.map((s) => ({ studentId: student.id, subjectId: s.id })));

  revalidatePath("/admin/students");
  revalidatePath("/admin/mentors");
  return { ok: true, message: `${v.name} added`, data: { email: v.email, password, studentId: student.id } };
}

const NewMentorSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().transform((v) => v.trim().toLowerCase()),
  phone: optionalText(20),
  title: optionalText(60),
});

export async function createMentorAction(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser("admin");
  const parsed = NewMentorSchema.safeParse(formObject(formData));
  if (!parsed.success) return zodFail(parsed.error);
  const v = parsed.data;
  if (await emailTaken(v.email)) return { ok: false, error: "An account with this email already exists.", fieldErrors: { email: ["Already in use"] } };
  const password = tempPassword();
  await db.insert(users).values({ ...v, role: "mentor", passwordHash: await hashPassword(password) });
  revalidatePath("/admin/mentors");
  return { ok: true, message: `${v.name} added`, data: { email: v.email, password } };
}

export async function assignMentorAction(studentId: string, mentorId: string | null) {
  await requireUser("admin");
  if (mentorId) {
    const [m] = await db.select({ role: users.role }).from(users).where(eq(users.id, mentorId)).limit(1);
    if (m?.role !== "mentor") throw new Error("Not a mentor");
  }
  await db.update(students).set({ mentorId }).where(eq(students.id, studentId));
  revalidatePath("/admin/students", "layout");
  revalidatePath("/admin/mentors");
}
