import "server-only";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { analysisSnapshots } from "@/lib/db/schema";
import type { VerdictStatus } from "@/lib/engine/types";

export type StudentInsightSummary = {
  overall: number;
  predicted: number;
  status: VerdictStatus;
  at: Date;
  history: number[];
};

/** Latest verdict + predicted-score history per student, for lists and dashboards. */
export async function getStudentInsightsMap(studentIds: string[]) {
  const map = new Map<string, StudentInsightSummary>();
  if (!studentIds.length) return map;
  const rows = await db
    .select({
      studentId: analysisSnapshots.studentId,
      overall: analysisSnapshots.overall,
      predicted: analysisSnapshots.predicted,
      status: analysisSnapshots.status,
      createdAt: analysisSnapshots.createdAt,
    })
    .from(analysisSnapshots)
    .where(inArray(analysisSnapshots.studentId, studentIds))
    .orderBy(asc(analysisSnapshots.createdAt));
  for (const r of rows) {
    const prev = map.get(r.studentId);
    map.set(r.studentId, {
      overall: r.overall,
      predicted: r.predicted,
      status: r.status,
      at: r.createdAt,
      history: [...(prev?.history ?? []), r.overall].slice(-10),
    });
  }
  return map;
}

export async function getLatestSnapshot(studentId: string) {
  const [row] = await db
    .select()
    .from(analysisSnapshots)
    .where(eq(analysisSnapshots.studentId, studentId))
    .orderBy(desc(analysisSnapshots.createdAt))
    .limit(1);
  return row ?? null;
}

export async function getSnapshotHistory(studentId: string) {
  return db
    .select({
      id: analysisSnapshots.id,
      overall: analysisSnapshots.overall,
      predicted: analysisSnapshots.predicted,
      status: analysisSnapshots.status,
      createdAt: analysisSnapshots.createdAt,
      trigger: analysisSnapshots.trigger,
    })
    .from(analysisSnapshots)
    .where(eq(analysisSnapshots.studentId, studentId))
    .orderBy(asc(analysisSnapshots.createdAt));
}
