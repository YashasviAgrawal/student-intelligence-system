import "server-only";
import type { CurrentUser } from "@/lib/auth/dal";
import { canActOnStudent } from "@/lib/auth/permissions";
import { getStudentCore } from "@/features/students/queries";
import { getLatestSnapshot } from "@/features/diagnostics/queries";
import { getCurrentPlan } from "@/features/planner/queries";
import { getDueFollowUps, getNotes, getRecentActivity, getRoster } from "@/features/mentor/queries";
import { getExamsForStudent } from "@/features/records/queries";
import { getSubjects } from "@/features/curriculum/queries";
import { ApiError } from "./http";
import { toApiUser, toExamDTO, toPlanDTO, toProfileDTO, toRosterDTO } from "./mappers";
import { dayIndex } from "./student";
import type { MentorStudentDTO, MentorTodayDTO } from "./contracts";

/* Read models for the mentor app. */

export async function mentorToday(user: CurrentUser): Promise<MentorTodayDTO> {
  const [roster, followUps] = await Promise.all([getRoster(user.id), getDueFollowUps(user.id)]);
  const activity = await getRecentActivity(roster.map((r) => r.studentId));
  return {
    user: toApiUser(user),
    roster: roster.map(toRosterDTO),
    followUps: followUps.map(({ note, studentName, studentId }) => ({ noteId: note.id, studentId, studentName, body: note.body, followUpOn: note.followUpOn! })),
    activity: activity.map((a) => ({
      testId: a.testId,
      studentId: a.studentId,
      name: a.name,
      title: a.title,
      percent: a.max ? Math.round(((a.score ?? 0) / a.max) * 100) : 0,
      at: a.at!.toISOString(),
    })),
  };
}

export async function mentorRoster(user: CurrentUser) {
  return (await getRoster(user.id)).map(toRosterDTO);
}

export async function mentorStudent(user: CurrentUser, studentId: string): Promise<MentorStudentDTO> {
  if (!(await canActOnStudent(user, studentId))) throw new ApiError(404, "Student not found");
  const s = await getStudentCore({ studentId });
  if (!s) throw new ApiError(404, "Student not found");
  const [snap, plan, notes, exams, subjects] = await Promise.all([
    getLatestSnapshot(studentId),
    s.onboardedAt ? getCurrentPlan(studentId) : null,
    getNotes(studentId),
    getExamsForStudent(studentId),
    getSubjects(),
  ]);
  return {
    student: toProfileDTO(s),
    report: snap?.report ?? null,
    reportAt: snap?.createdAt.toISOString() ?? null,
    plan: toPlanDTO(plan),
    todayIndex: dayIndex(plan?.weekStart),
    notes: notes.map(({ note, mentorName }) => ({
      id: note.id,
      kind: note.kind,
      body: note.body,
      followUpOn: note.followUpOn,
      followUpDone: note.followUpDone,
      createdAt: note.createdAt.toISOString(),
      mentorName,
    })),
    exams: exams.map(toExamDTO),
    subjects: subjects.map((x) => ({ id: x.id, code: x.code, name: x.name, shortName: x.shortName, colorSlot: x.colorSlot })),
  };
}
