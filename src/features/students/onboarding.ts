import "server-only";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { examResults, exams, studentSubjects, students, studyProfiles, subjects, RATINGS } from "@/lib/db/schema";
import type { CurrentUser } from "@/lib/auth/dal";
import { ApiError } from "@/lib/api/http";
import type { OnboardingInitialDTO, StudyHabitsDTO } from "@/lib/api/contracts";
import { isoDate } from "@/lib/time";
import { ASPIRATIONS } from "@/lib/grades";
import { firstName } from "@/lib/utils";
import { refreshAnalysis } from "@/features/diagnostics/service";
import { getStudentCore } from "./queries";
import { StudyHabitsSchema } from "./habits";

/* Student onboarding (M03): used by the mobile app via /api/v1/student/onboarding. */

const pct = z.coerce.number().min(0).max(100);

export const OnboardingSchema = z.object({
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

export async function onboardingInitial(user: CurrentUser): Promise<OnboardingInitialDTO> {
  const student = await getStudentCore({ userId: user.id });
  if (!student) throw new ApiError(404, "Student profile not found");
  const class9: Record<string, number | null> = {};
  const [c9] = await db
    .select({ id: exams.id })
    .from(exams)
    .where(and(eq(exams.studentId, student.id), eq(exams.type, "class9_final")))
    .limit(1);
  if (c9) {
    const rows = await db.select().from(examResults).where(eq(examResults.examId, c9.id));
    for (const r of rows) class9[r.subjectId] = Math.round((r.marksObtained / r.maxMarks) * 100);
  }
  const overall = student.targetPercentage ?? 85;
  return {
    firstName: firstName(user.name),
    isEdit: !!student.onboardedAt,
    subjects: student.subjects.map((s) => ({ id: s.subjectId, code: s.code, name: s.name, shortName: s.shortName, colorSlot: s.colorSlot })),
    aspirations: [...ASPIRATIONS],
    value: {
      about: {
        school: student.school ?? "",
        section: student.section ?? "",
        city: student.city ?? "",
        dateOfBirth: student.dateOfBirth ?? "",
        guardianName: student.guardianName ?? "",
        guardianPhone: student.guardianPhone ?? "",
      },
      class9,
      ratings: Object.fromEntries(student.subjects.filter((s) => s.selfRating).map((s) => [s.subjectId, s.selfRating!])),
      target: {
        overall,
        perSubject: Object.fromEntries(student.subjects.map((s) => [s.subjectId, s.targetPercentage ?? overall])),
        aspiration: student.aspiration ?? "",
        motivation: student.motivation ?? "",
      },
      habits: (student.habits as StudyHabitsDTO | null) ?? null,
    },
  };
}

export async function completeOnboarding(user: CurrentUser, raw: unknown) {
  const parsed = OnboardingSchema.safeParse(raw);
  if (!parsed.success) throw new ApiError(400, parsed.error.issues[0]?.message ?? "Please check your answers.");
  const v = parsed.data;

  const [student] = await db.select().from(students).where(eq(students.userId, user.id)).limit(1);
  if (!student) throw new ApiError(404, "Your student profile wasn't found. Ask your admin.");
  const firstTime = !student.onboardedAt;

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
      await tx.insert(examResults).values(marks.map(([subjectId, m]) => ({ examId: exam.id, subjectId, marksObtained: m, maxMarks: 100 })));
    }
  });

  await refreshAnalysis(student.id, "profile_updated");
  return { ok: true, firstTime };
}
