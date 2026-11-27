import "server-only";
import { and, desc, eq, inArray, isNotNull, isNull, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { analysisSnapshots, attempts, mentorNotes, notifications, planTasks, students, studyProfiles, tests, users, weeklyPlans } from "@/lib/db/schema";
import { alertsFor, attentionScore, type Alert } from "@/lib/engine/alerts";
import { isoDate, startOfWeek, addDays, DAY_MS } from "@/lib/time";
import type { VerdictStatus } from "@/lib/engine/types";

export type RosterRow = {
  studentId: string;
  userId: string;
  name: string;
  school: string | null;
  section: string | null;
  target: number | null;
  onboarded: boolean;
  status: VerdictStatus | null;
  current: number | null;
  predicted: number | null;
  history: number[];
  focus: string[];
  lastTestAt: Date | null;
  weekDone: number;
  weekTotal: number;
  alerts: Alert[];
  attention: number;
};

/** Every student of a mentor (or all students for an admin view) with alerts. */
export async function getRoster(mentorId: string | null): Promise<RosterRow[]> {
  const base = await db
    .select({ id: students.id, userId: users.id, name: users.name, school: students.school, section: students.section, target: students.targetPercentage, onboardedAt: students.onboardedAt })
    .from(students)
    .innerJoin(users, eq(users.id, students.userId))
    .where(mentorId ? eq(students.mentorId, mentorId) : undefined);
  if (!base.length) return [];
  const ids = base.map((b) => b.id);
  const now = Date.now();
  const thisWeek = isoDate(startOfWeek());
  const lastWeek = isoDate(addDays(startOfWeek(), -7));

  const [snaps, lastTests, plans, habits] = await Promise.all([
    db
      .select({ studentId: analysisSnapshots.studentId, overall: analysisSnapshots.overall, predicted: analysisSnapshots.predicted, status: analysisSnapshots.status, report: analysisSnapshots.report, createdAt: analysisSnapshots.createdAt })
      .from(analysisSnapshots)
      .where(inArray(analysisSnapshots.studentId, ids))
      .orderBy(analysisSnapshots.createdAt),
    db
      .select({ studentId: attempts.studentId, at: sql<Date | null>`max(${attempts.submittedAt})`.mapWith(attempts.submittedAt) })
      .from(attempts)
      .where(and(inArray(attempts.studentId, ids), isNotNull(attempts.submittedAt)))
      .groupBy(attempts.studentId),
    db
      .select({ studentId: weeklyPlans.studentId, weekStart: weeklyPlans.weekStart, total: sql<number>`count(${planTasks.id})`, done: sql<number>`sum(case when ${planTasks.doneAt} is not null then 1 else 0 end)` })
      .from(weeklyPlans)
      .leftJoin(planTasks, eq(planTasks.planId, weeklyPlans.id))
      .where(and(inArray(weeklyPlans.studentId, ids), inArray(weeklyPlans.weekStart, [thisWeek, lastWeek])))
      .groupBy(weeklyPlans.id),
    db.select({ studentId: studyProfiles.studentId, answers: studyProfiles.answers }).from(studyProfiles).where(inArray(studyProfiles.studentId, ids)),
  ]);

  return base
    .map((b) => {
      const mine = snaps.filter((s) => s.studentId === b.id);
      const latest = mine.at(-1);
      const prev = mine.at(-2);
      const lt = lastTests.find((x) => x.studentId === b.id)?.at;
      const lastTestAt = lt ?? null;
      const pw = plans.find((p) => p.studentId === b.id && p.weekStart === lastWeek);
      const cw = plans.find((p) => p.studentId === b.id && p.weekStart === thisWeek);
      const anxiety = habits.find((h) => h.studentId === b.id)?.answers.examAnxiety ?? null;
      const alerts = alertsFor({
        onboarded: !!b.onboardedAt,
        status: latest?.status ?? null,
        predicted: latest?.predicted ?? null,
        target: b.target,
        current: latest?.overall ?? null,
        previousCurrent: prev?.overall ?? null,
        daysSinceLastTest: lastTestAt ? Math.floor((now - lastTestAt.getTime()) / DAY_MS) : null,
        lastWeekCompletion: pw && Number(pw.total) ? Number(pw.done) / Number(pw.total) : null,
        examAnxiety: anxiety,
      });
      return {
        studentId: b.id,
        userId: b.userId,
        name: b.name,
        school: b.school,
        section: b.section,
        target: b.target,
        onboarded: !!b.onboardedAt,
        status: latest?.status ?? null,
        current: latest?.overall ?? null,
        predicted: latest?.predicted ?? null,
        history: mine.map((s) => s.overall).slice(-8),
        focus: latest?.report.subjects.filter((s) => s.isFocus).map((s) => s.shortName) ?? [],
        lastTestAt,
        weekDone: Number(cw?.done ?? 0),
        weekTotal: Number(cw?.total ?? 0),
        alerts,
        attention: attentionScore(alerts),
      };
    })
    .sort((a, b) => b.attention - a.attention || a.name.localeCompare(b.name));
}

export async function getNotes(studentId: string) {
  return db
    .select({ note: mentorNotes, mentorName: users.name })
    .from(mentorNotes)
    .innerJoin(users, eq(users.id, mentorNotes.mentorId))
    .where(eq(mentorNotes.studentId, studentId))
    .orderBy(desc(mentorNotes.createdAt));
}

export async function getDueFollowUps(mentorId: string) {
  const today = isoDate(new Date());
  return db
    .select({ note: mentorNotes, studentName: users.name, studentId: students.id })
    .from(mentorNotes)
    .innerJoin(students, eq(students.id, mentorNotes.studentId))
    .innerJoin(users, eq(users.id, students.userId))
    .where(and(eq(mentorNotes.mentorId, mentorId), eq(mentorNotes.followUpDone, false), isNotNull(mentorNotes.followUpOn), lte(mentorNotes.followUpOn, today)))
    .orderBy(mentorNotes.followUpOn);
}

export async function getRecentActivity(studentIds: string[], days = 7) {
  if (!studentIds.length) return [];
  const since = new Date(Date.now() - days * DAY_MS);
  const rows = await db
    .select({ testId: tests.id, title: tests.title, studentId: tests.studentId, name: users.name, score: attempts.score, max: attempts.maxScore, at: attempts.submittedAt })
    .from(attempts)
    .innerJoin(tests, eq(tests.id, attempts.testId))
    .innerJoin(students, eq(students.id, tests.studentId))
    .innerJoin(users, eq(users.id, students.userId))
    .where(and(inArray(tests.studentId, studentIds), isNotNull(attempts.submittedAt)))
    .orderBy(desc(attempts.submittedAt))
    .limit(12);
  return rows.filter((r) => r.at && r.at >= since);
}

export async function getNotificationsFor(userId: string) {
  return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(40);
}

export async function unreadCount(userId: string) {
  const [r] = await db.select({ n: sql<number>`count(*)` }).from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return Number(r?.n ?? 0);
}
