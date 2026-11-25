import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { examResults, exams } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/dal";
import { getStudentCore } from "@/features/students/queries";
import { OnboardingWizard, type WizardInitial } from "@/features/students/components/onboarding-wizard";
import { firstName } from "@/lib/utils";

export const metadata: Metadata = { title: "Set up your profile" };

export default async function OnboardingPage() {
  const user = await requireUser("student");
  const student = await getStudentCore({ userId: user.id });
  if (!student) redirect("/login");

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
  const initial: WizardInitial = {
    firstName: firstName(user.name),
    isEdit: !!student.onboardedAt,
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
    habits: student.habits,
  };

  return (
    <OnboardingWizard
      subjects={student.subjects.map(({ subjectId, code, name, shortName, colorSlot }) => ({ subjectId, code, name, shortName, colorSlot }))}
      initial={initial}
    />
  );
}
