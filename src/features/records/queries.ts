import "server-only";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { examResults, exams, subjects } from "@/lib/db/schema";

export const EXAM_TYPE_LABEL: Record<string, string> = {
  class9_final: "Class 9 final",
  unit_test: "Unit test",
  half_yearly: "Half-yearly",
  pre_board: "Pre-board",
  mock: "Mock test",
  other: "Other",
};

export async function getExamsForStudent(studentId: string) {
  const rows = await db.select().from(exams).where(eq(exams.studentId, studentId)).orderBy(desc(exams.heldOn));
  if (!rows.length) return [];
  const results = await db
    .select({
      examId: examResults.examId,
      subjectId: examResults.subjectId,
      marksObtained: examResults.marksObtained,
      maxMarks: examResults.maxMarks,
      code: subjects.code,
      shortName: subjects.shortName,
      colorSlot: subjects.colorSlot,
      order: subjects.order,
    })
    .from(examResults)
    .innerJoin(subjects, eq(subjects.id, examResults.subjectId))
    .where(inArray(examResults.examId, rows.map((r) => r.id)))
    .orderBy(asc(subjects.order));
  return rows.map((e) => {
    const res = results
      .filter((r) => r.examId === e.id)
      .map((r) => ({ ...r, pct: (r.marksObtained / r.maxMarks) * 100 }));
    const avg = res.length ? res.reduce((s, r) => s + r.pct, 0) / res.length : null;
    return { ...e, results: res, average: avg };
  });
}

export type ExamWithResults = Awaited<ReturnType<typeof getExamsForStudent>>[number];
