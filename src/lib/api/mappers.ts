import "server-only";
import type { StudentCore } from "@/features/students/queries";
import type { PlanWithTasks } from "@/features/planner/build";
import type { StudentTestRow } from "@/features/tests/queries";
import { EXAM_TYPE_LABEL, type ExamWithResults } from "@/features/records/queries";
import type { RosterRow } from "@/features/mentor/queries";
import type { Notification } from "@/lib/db/schema";
import type { CurrentUser } from "@/lib/auth/dal";
import type {
  ApiUser,
  ExamDTO,
  NotificationDTO,
  PlanDTO,
  RosterRowDTO,
  StudentProfileDTO,
  StudyHabitsDTO,
  TestListItemDTO,
} from "./contracts";

const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);

export const toApiUser = (u: CurrentUser): ApiUser => ({ id: u.id, name: u.name, email: u.email, role: u.role, title: u.title });

export function toProfileDTO(s: StudentCore): StudentProfileDTO {
  return {
    id: s.id,
    onboarded: !!s.onboardedAt,
    school: s.school,
    section: s.section,
    city: s.city,
    dateOfBirth: s.dateOfBirth,
    guardianName: s.guardianName,
    guardianPhone: s.guardianPhone,
    targetPercentage: s.targetPercentage,
    aspiration: s.aspiration,
    motivation: s.motivation,
    user: { id: s.user.id, name: s.user.name, email: s.user.email, phone: s.user.phone, lastLoginAt: iso(s.user.lastLoginAt) },
    mentor: s.mentor ? { id: s.mentor.id!, name: s.mentor.name!, title: s.mentor.title ?? null, phone: s.mentor.phone ?? null, email: s.mentor.email! } : null,
    subjects: s.subjects.map((x) => ({
      id: x.subjectId,
      subjectId: x.subjectId,
      code: x.code,
      name: x.name,
      shortName: x.shortName,
      colorSlot: x.colorSlot,
      selfRating: x.selfRating ?? null,
      targetPercentage: x.targetPercentage ?? null,
    })),
    habits: (s.habits as StudyHabitsDTO | null) ?? null,
  };
}

export function toPlanDTO(p: PlanWithTasks | null): PlanDTO | null {
  if (!p) return null;
  return {
    id: p.id,
    weekStart: p.weekStart,
    focus: p.focus,
    budgetMinutes: p.budgetMinutes,
    targets: p.targets,
    recommendations: p.recommendations,
    mentorNote: p.mentorNote,
    mentorReviewedAt: iso(p.mentorReviewedAt),
    tasks: p.tasks.map((t) => ({
      id: t.id,
      kind: t.kind,
      title: t.title,
      detail: t.detail,
      reason: t.reason,
      minutes: t.minutes,
      day: t.day,
      priority: t.priority,
      subjectId: t.subjectId,
      chapterId: t.chapterId,
      doneAt: iso(t.doneAt),
      fromMentor: !!t.addedBy && t.reason.startsWith("Added by"),
    })),
  };
}

export function toTestItem(t: StudentTestRow): TestListItemDTO {
  return {
    id: t.id,
    title: t.title,
    kind: t.kind,
    status: t.status,
    durationMin: t.durationMin,
    subjectIds: t.subjectIds,
    questionCount: Number(t.questionCount),
    createdAt: t.createdAt.toISOString(),
    score: t.score,
    maxScore: t.maxScore,
    submittedAt: iso(t.submittedAt),
    deadlineAt: iso(t.deadlineAt),
  };
}

export function toExamDTO(e: ExamWithResults): ExamDTO {
  return {
    id: e.id,
    name: e.name,
    type: e.type,
    typeLabel: EXAM_TYPE_LABEL[e.type] ?? e.type,
    heldOn: e.heldOn,
    average: e.average,
    results: e.results.map((r) => ({ subjectId: r.subjectId, code: r.code, shortName: r.shortName, colorSlot: r.colorSlot, marksObtained: r.marksObtained, maxMarks: r.maxMarks, pct: r.pct })),
  };
}

export const toNotificationDTO = (n: Notification): NotificationDTO => ({
  id: n.id,
  kind: n.kind,
  title: n.title,
  body: n.body,
  href: n.href,
  readAt: iso(n.readAt),
  createdAt: n.createdAt.toISOString(),
});

export const toRosterDTO = (r: RosterRow): RosterRowDTO => ({ ...r, lastTestAt: iso(r.lastTestAt) });
