import "server-only";
import { and, asc, eq, gte, inArray, isNotNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { analysisSnapshots, attempts, planTasks, students, users, weeklyPlans } from "@/lib/db/schema";
import { getRoster } from "@/features/mentor/queries";
import type { AnalysisReport } from "@/lib/engine/types";
import { DAY_MS, isoDate, startOfWeek } from "@/lib/time";
import { formatDate } from "@/lib/utils";

/** Cohort-level analytics for the admin dashboard and reports (M09). */
export async function getCohortOverview() {
  const roster = await getRoster(null);
  const ids = roster.map((r) => r.studentId);
  const snaps = ids.length
    ? await db
        .select({ studentId: analysisSnapshots.studentId, report: analysisSnapshots.report, createdAt: analysisSnapshots.createdAt, overall: analysisSnapshots.overall, predicted: analysisSnapshots.predicted })
        .from(analysisSnapshots)
        .orderBy(asc(analysisSnapshots.createdAt))
    : [];
  const latest = new Map<string, AnalysisReport>();
  for (const s of snaps) latest.set(s.studentId, s.report);
  const reports = [...latest.values()];

  // Subject band distribution.
  const subjectMap = new Map<string, { code: string; shortName: string; colorSlot: number; weak: number; average: number; strong: number; avg: number[] }>();
  for (const r of reports)
    for (const s of r.subjects) {
      const e = subjectMap.get(s.subjectId) ?? { code: s.code, shortName: s.shortName, colorSlot: s.colorSlot, weak: 0, average: 0, strong: 0, avg: [] };
      if (s.band) e[s.band]++;
      if (s.score != null) e.avg.push(s.score);
      subjectMap.set(s.subjectId, e);
    }
  const subjects = [...subjectMap.values()].map((s) => ({ ...s, mean: s.avg.length ? s.avg.reduce((a, b) => a + b, 0) / s.avg.length : 0 }));

  // Chapters costing the cohort the most marks.
  const chapterMap = new Map<string, { name: string; subjectShort: string; colorSlot: number; subjectCode: string; risk: number; weak: number; weightage: number }>();
  for (const r of reports)
    for (const c of r.chapters) {
      const e = chapterMap.get(c.chapterId) ?? { name: c.name, subjectShort: c.subjectShort, colorSlot: c.colorSlot, subjectCode: c.subjectCode, risk: 0, weak: 0, weightage: c.weightage };
      e.risk += c.marksAtRisk;
      if (c.band === "weak" && !c.estimated) e.weak++;
      chapterMap.set(c.chapterId, e);
    }
  const chapters = [...chapterMap.entries()]
    .map(([chapterId, c]) => ({ chapterId, ...c, avgRisk: reports.length ? c.risk / reports.length : 0 }))
    .sort((a, b) => b.avgRisk - a.avgRisk)
    .slice(0, 8);

  // Cohort trend: weekly mean of each student's latest snapshot that week.
  const weekly = new Map<string, Map<string, number>>();
  for (const s of snaps) {
    const wk = isoDate(startOfWeek(s.createdAt));
    const m = weekly.get(wk) ?? new Map<string, number>();
    m.set(s.studentId, s.overall);
    weekly.set(wk, m);
  }
  const trend = [...weekly.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([wk, m]) => ({ label: formatDate(wk, true), current: Math.round(([...m.values()].reduce((a, b) => a + b, 0) / m.size) * 10) / 10 }));

  // Activity this week.
  const weekStart = startOfWeek();
  const [[{ testsThisWeek }], planRows] = await Promise.all([
    db.select({ testsThisWeek: sql<number>`count(*)` }).from(attempts).where(and(isNotNull(attempts.submittedAt), gte(attempts.submittedAt, new Date(Date.now() - 7 * DAY_MS)))),
    db
      .select({ total: sql<number>`count(${planTasks.id})`, done: sql<number>`sum(case when ${planTasks.doneAt} is not null then 1 else 0 end)` })
      .from(weeklyPlans)
      .innerJoin(planTasks, eq(planTasks.planId, weeklyPlans.id))
      .where(eq(weeklyPlans.weekStart, isoDate(weekStart))),
  ]);
  const planCompletion = Number(planRows[0]?.total) ? Number(planRows[0].done) / Number(planRows[0].total) : 0;

  const withVerdict = roster.filter((r) => r.status);
  const mentorRows = ids.length
    ? await db
        .select({ studentId: students.id, mentorId: students.mentorId, mentorName: users.name })
        .from(students)
        .leftJoin(users, eq(users.id, students.mentorId))
        .where(inArray(students.id, ids))
    : [];

  return {
    roster,
    totals: {
      students: roster.length,
      onboarded: roster.filter((r) => r.onboarded).length,
      analysed: withVerdict.length,
      onTrack: withVerdict.filter((r) => r.status === "on_track").length,
      atRisk: withVerdict.filter((r) => r.status === "at_risk").length,
      offTrack: withVerdict.filter((r) => r.status === "off_track").length,
      avgPredicted: withVerdict.length ? withVerdict.reduce((s, r) => s + (r.predicted ?? 0), 0) / withVerdict.length : 0,
      avgTarget: withVerdict.length ? withVerdict.reduce((s, r) => s + (r.target ?? 0), 0) / withVerdict.length : 0,
      testsThisWeek: Number(testsThisWeek),
      planCompletion,
    },
    subjects,
    chapters,
    trend,
    mentorOf: new Map(mentorRows.map((m) => [m.studentId, m.mentorName])),
  };
}
