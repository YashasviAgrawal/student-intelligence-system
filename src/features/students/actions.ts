"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { examResults, exams, studentSubjects, students, studyProfiles, subjects, users, RATINGS } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/dal";
import { hashPassword, tempPassword } from "@/lib/auth/password";
import { formObject, zodFail, type ActionState } from "@/lib/action-state";
import { isoDate } from "@/lib/time";
import { StudyHabitsSchema } from "./habits";
import { refreshAnalysis } from "@/features/diagnostics/service";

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

/* ── Student onboarding ─────────────────────────────────────────── */

const pct = z.coerce.number().min(0).max(100);

const OnboardingSchema = z.object({
  about: z.object({
    school: z.string().trim().min(2, "Enter your school").max(120),
    section: z.string().trim().max(20).optional().default(""),
    city: z.string().trim().max(60).optional().default(""),
    dateOfBirth: z.string().optional().default(""),
    guardianName: z.string().trim().max(80).optional().default(""),
    guardianPhone: z.string().trim().max(20).optional().default(""),
  }),
  class9: z.record(z.string(), pct.nullable()),
  ratings: z.record(z.string(), z.enum(RATINGS)),
  target: z.object({
    overall: pct.min(33, "Aim for at least 33%"),
    perSubject: z.record(z.string(), pct),
    aspiration: z.string().max(80).optional().default(""),
    motivation: z.string().max(400).optional().default(""),
  }),
  habits: StudyHabitsSchema,
});

export type OnboardingPayload = z.input<typeof OnboardingSchema>;

export async function completeOnboardingAction(payload: OnboardingPayload): Promise<{ error?: string }> {
  const user = await requireUser("student");
  const parsed = OnboardingSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check your answers." };
  const v = parsed.data;

  const [student] = await db.select().from(students).where(eq(students.userId, user.id)).limit(1);
  if (!student) return { error: "Your student profile wasn't found. Ask your admin." };

  const subs = await db.select({ id: subjects.id }).from(subjects);
  const subjectIds = new Set(subs.map((s) => s.id));

  await db.transaction(async (tx) => {
    await tx
      .update(students)
      .set({
        school: v.about.school,
        section: v.about.section || null,
        city: v.about.city || null,
        dateOfBirth: v.about.dateOfBirth || null,
        guardianName: v.about.guardianName || null,
        guardianPhone: v.about.guardianPhone || null,
        targetPercentage: v.target.overall,
        aspiration: v.target.aspiration || null,
        motivation: v.target.motivation || null,
        onboardedAt: student.onboardedAt ?? new Date(),
      })
      .where(eq(students.id, student.id));

    for (const subjectId of subjectIds) {
      const values = {
        selfRating: v.ratings[subjectId] ?? null,
        targetPercentage: v.target.perSubject[subjectId] ?? v.target.overall,
      };
      const [existing] = await tx
        .select({ id: studentSubjects.id })
        .from(studentSubjects)
        .where(and(eq(studentSubjects.studentId, student.id), eq(studentSubjects.subjectId, subjectId)))
        .limit(1);
      if (existing) await tx.update(studentSubjects).set(values).where(eq(studentSubjects.id, existing.id));
      else await tx.insert(studentSubjects).values({ studentId: student.id, subjectId, ...values });
    }

    await tx
      .insert(studyProfiles)
      .values({ studentId: student.id, answers: v.habits })
      .onConflictDoUpdate({ target: studyProfiles.studentId, set: { answers: v.habits, updatedAt: new Date() } });

    // Class 9 marks become the first entry of the exam history (M04).
    const marks = Object.entries(v.class9).filter(([id, m]) => subjectIds.has(id) && m != null) as [string, number][];
    if (marks.length) {
      const [prev] = await tx
        .select({ id: exams.id })
        .from(exams)
        .where(and(eq(exams.studentId, student.id), eq(exams.type, "class9_final")))
        .limit(1);
      if (prev) await tx.delete(exams).where(eq(exams.id, prev.id));
      const heldOn = new Date();
      heldOn.setMonth(2, 15);
      if (heldOn > new Date()) heldOn.setFullYear(heldOn.getFullYear() - 1);
      const [exam] = await tx
        .insert(exams)
        .values({ studentId: student.id, name: "Class 9 final", type: "class9_final", heldOn: isoDate(heldOn), enteredBy: user.id })
        .returning();
      await tx
        .insert(examResults)
        .values(marks.map(([subjectId, m]) => ({ examId: exam.id, subjectId, marksObtained: m, maxMarks: 100 })));
    }
  });

  await refreshAnalysis(student.id, "profile_updated");
  revalidatePath("/", "layout");
  redirect(student.onboardedAt ? "/student/profile" : "/student?welcome=1");
}
