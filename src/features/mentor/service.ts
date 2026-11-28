import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { mentorNotes, notifications, students } from "@/lib/db/schema";
import type { CurrentUser } from "@/lib/auth/dal";
import { assertCanActOnStudent } from "@/lib/auth/permissions";
import { ApiError } from "@/lib/api/http";
import { notify } from "./notify";

/* Mentor interventions (M10), called by the mobile API. */

export const NoteSchema = z.object({
  kind: z.enum(["session", "observation", "parent_call"]),
  body: z.string().trim().min(3, "Write a short note").max(1000),
  followUpOn: z
    .string()
    .nullish()
    .transform((v) => (v ? v : null))
    .pipe(z.iso.date("Pick a valid date").nullable()),
});

export async function addNote(user: CurrentUser, studentId: string, input: z.infer<typeof NoteSchema>) {
  await assertCanActOnStudent(user, studentId);
  const [n] = await db.insert(mentorNotes).values({ ...input, studentId, mentorId: user.id }).returning();
  return n.id;
}

export async function completeFollowUp(user: CurrentUser, noteId: string) {
  const [n] = await db.select({ studentId: mentorNotes.studentId }).from(mentorNotes).where(eq(mentorNotes.id, noteId)).limit(1);
  if (!n) throw new ApiError(404, "Note not found");
  await assertCanActOnStudent(user, n.studentId);
  await db.update(mentorNotes).set({ followUpDone: true }).where(eq(mentorNotes.id, noteId));
}

export const NudgeSchema = z.object({ message: z.string().trim().min(3, "Write a short message").max(300) });

/** A short message that lands in the student's app inbox (and is logged as a note). */
export async function nudge(user: CurrentUser, studentId: string, message: string) {
  await assertCanActOnStudent(user, studentId);
  const [s] = await db.select({ userId: students.userId }).from(students).where(eq(students.id, studentId)).limit(1);
  if (!s) throw new ApiError(404, "Student not found");
  await notify(s.userId, { kind: "nudge", title: `${user.name.split(" ")[0]} sent you a message`, body: message, href: "/notifications" });
  await db.insert(mentorNotes).values({ mentorId: user.id, studentId, kind: "nudge", body: message });
}

export async function markAllRead(userId: string) {
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
}
