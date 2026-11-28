import "server-only";
import type { CurrentUser } from "@/lib/auth/dal";
import { getStudentCore } from "@/features/students/queries";
import { getLatestSnapshot } from "@/features/diagnostics/queries";
import { getCurrentPlan, getPlanHistory, weekStreak } from "@/features/planner/queries";
import { listTestsForStudent } from "@/features/tests/queries";
import { getExamsForStudent } from "@/features/records/queries";
import { getProgressData } from "@/features/progress/queries";
import { compareReports } from "@/features/progress/compare";
import { getNotificationsFor, unreadCount } from "@/features/mentor/queries";
import { ApiError } from "./http";
import { toApiUser, toExamDTO, toNotificationDTO, toPlanDTO, toProfileDTO, toTestItem } from "./mappers";
import type { InsightsDTO, PlanResponseDTO, ProgressDTO, StudentHomeDTO } from "./contracts";

/* Read models for the student app. */

export async function studentFor(user: CurrentUser) {
  const s = await getStudentCore({ userId: user.id });
  if (!s) throw new ApiError(404, "Student profile not found. Ask your school admin.");
  return s;
}

/** 0 = Monday … 6 = Sunday, relative to the plan week. */
export function dayIndex(weekStart?: string | null, now = new Date()) {
  if (!weekStart) return (now.getDay() + 6) % 7;
  const monday = new Date(`${weekStart}T00:00:00`);
  return Math.min(6, Math.max(0, Math.floor((now.getTime() - monday.getTime()) / 86_400_000)));
}

export async function studentHome(user: CurrentUser): Promise<StudentHomeDTO> {
  const s = await studentFor(user);
  const [snap, plan, tests, unread, history] = await Promise.all([
    getLatestSnapshot(s.id),
    s.onboardedAt ? getCurrentPlan(s.id) : null,
    listTestsForStudent(s.id),
    unreadCount(user.id),
    getPlanHistory(s.id),
  ]);
  const next = tests.find((t) => t.status !== "submitted");
  return {
    user: toApiUser(user),
    student: toProfileDTO(s),
    report: snap?.report ?? null,
    reportAt: snap?.createdAt.toISOString() ?? null,
    hasDiagnostic: tests.some((t) => t.kind === "diagnostic" && t.status === "submitted"),
    plan: toPlanDTO(plan),
    todayIndex: dayIndex(plan?.weekStart),
    nextTest: next ? toTestItem(next) : null,
    unread,
    weeklyStreak: weekStreak(history),
  };
}

export async function studentInsights(user: CurrentUser): Promise<InsightsDTO> {
  const s = await studentFor(user);
  const snap = await getLatestSnapshot(s.id);
  return { report: snap?.report ?? null, createdAt: snap?.createdAt.toISOString() ?? null };
}

export async function studentPlan(user: CurrentUser): Promise<PlanResponseDTO> {
  const s = await studentFor(user);
  const [plan, snap, history] = await Promise.all([getCurrentPlan(s.id), getLatestSnapshot(s.id), getPlanHistory(s.id)]);
  return { plan: toPlanDTO(plan), report: snap?.report ?? null, streak: weekStreak(history), history, todayIndex: dayIndex(plan?.weekStart) };
}

export async function progressFor(studentId: string): Promise<ProgressDTO> {
  const p = await getProgressData(studentId);
  const r = p.latest?.report ?? null;
  const diff = r ? compareReports(p.previous?.report, r) : null;
  return {
    report: r,
    reportAt: p.latest?.createdAt.toISOString() ?? null,
    previousAt: p.previous?.createdAt.toISOString() ?? null,
    diff: diff
      ? {
          ...diff,
          improved: diff.improved.map(({ chapterId, name, subjectShort, delta }) => ({ chapterId, name, subjectShort, delta })),
          declined: diff.declined.map(({ chapterId, name, subjectShort, delta }) => ({ chapterId, name, subjectShort, delta })),
        }
      : null,
    timeline: p.timeline,
    examRows: p.examRows,
    plans: p.plans,
  };
}

export async function studentTests(user: CurrentUser) {
  const s = await studentFor(user);
  return { tests: (await listTestsForStudent(s.id)).map(toTestItem), subjects: s.subjects.map((x) => ({ id: x.subjectId, code: x.code, name: x.name, shortName: x.shortName, colorSlot: x.colorSlot })) };
}

export async function studentExams(studentId: string) {
  return (await getExamsForStudent(studentId)).map(toExamDTO);
}

export async function notificationsFor(userId: string) {
  return (await getNotificationsFor(userId)).map(toNotificationDTO);
}
