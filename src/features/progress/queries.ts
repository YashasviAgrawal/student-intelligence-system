import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { analysisSnapshots } from "@/lib/db/schema";
import { getSnapshotHistory } from "@/features/diagnostics/queries";
import { getPlanHistory } from "@/features/planner/queries";
import { formatDate } from "@/lib/utils";

/** Everything the progress views need for one student. */
export async function getProgressData(studentId: string) {
  const [history, latestTwo, plans] = await Promise.all([
    getSnapshotHistory(studentId),
    db
      .select({ report: analysisSnapshots.report, createdAt: analysisSnapshots.createdAt })
      .from(analysisSnapshots)
      .where(eq(analysisSnapshots.studentId, studentId))
      .orderBy(desc(analysisSnapshots.createdAt))
      .limit(2),
    getPlanHistory(studentId, 6),
  ]);
  const latest = latestTwo[0] ?? null;
  const previous = latestTwo[1] ?? null;

  // One point per day (last snapshot that day) so the line reads cleanly.
  const byDay = new Map<string, (typeof history)[number]>();
  for (const h of history) byDay.set(h.createdAt.toISOString().slice(0, 10), h);
  const timeline = [...byDay.values()].map((h) => ({
    label: formatDate(h.createdAt, true),
    current: Math.round(h.overall * 10) / 10,
    predicted: Math.round(h.predicted * 10) / 10,
  }));

  const examRows: Record<string, string | number | null>[] = [];
  if (latest) {
    const labels = new Map<string, string>();
    for (const s of latest.report.subjects) for (const p of s.history) labels.set(p.date, p.label);
    for (const [date, label] of [...labels.entries()].sort()) {
      const row: Record<string, string | number | null> = { label: label.replace("Unit Test", "UT").replace("Class 9 final", "Class 9") };
      for (const s of latest.report.subjects) row[s.code] = s.history.find((p) => p.date === date)?.pct ?? null;
      examRows.push(row);
    }
  }
  return { latest, previous, timeline, examRows, plans };
}
