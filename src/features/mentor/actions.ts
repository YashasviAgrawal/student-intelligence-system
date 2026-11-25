"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { mentorNotes, notifications, students, NOTE_KINDS } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/dal";
import { assertCanActOnStudent } from "@/lib/auth/permissions";
import type { ActionState } from "@/lib/action-state";
import { notify } from "./notify";

const NoteSchema = z.object({
  studentId: z.string().min(1),
  kind: z.enum(NOTE_KINDS),
  body: z.string().trim().min(3, "Write a short note").max(1000),
  followUpOn: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .pipe(z.iso.date().nullable()),
});

export async function addNoteAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("mentor", "admin");
  const parsed = NoteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  await assertCanActOnStudent(user, parsed.data.studentId);
  await db.insert(mentorNotes).values({ ...parsed.data, mentorId: user.id });
  revalidatePath("/mentor", "layout");
  revalidatePath("/admin/students", "layout");
  return { ok: true, message: parsed.data.followUpOn ? "Note saved · follow-up scheduled" : "Note saved" };
}

export async function completeFollowUpAction(noteId: string) {
  const user = await requireUser("mentor", "admin");
  const [n] = await db.select({ studentId: mentorNotes.studentId }).from(mentorNotes).where(eq(mentorNotes.id, noteId)).limit(1);
  if (!n) return;
  await assertCanActOnStudent(user, n.studentId);
  await db.update(mentorNotes).set({ followUpDone: true }).where(eq(mentorNotes.id, noteId));
  revalidatePath("/mentor", "layout");
}

const NudgeSchema = z.object({
  studentId: z.string().min(1),
  message: z.string().trim().min(3, "Write a short message").max(300),
});

/** A short message that lands in the student's app inbox (and is logged as a note). */
export async function nudgeAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("mentor", "admin");
  const parsed = NudgeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  await assertCanActOnStudent(user, parsed.data.studentId);
  const [s] = await db.select({ userId: students.userId }).from(students).where(eq(students.id, parsed.data.studentId)).limit(1);
  if (!s) return { ok: false, error: "Student not found" };
  await notify(s.userId, { kind: "nudge", title: `${user.name.split(" ")[0]} sent you a message`, body: parsed.data.message, href: "/student/notifications" });
  await db.insert(mentorNotes).values({ mentorId: user.id, studentId: parsed.data.studentId, kind: "nudge", body: parsed.data.message });
  revalidatePath("/mentor", "layout");
  return { ok: true, message: "Message sent to the student's app" };
}

export async function markNotificationsReadAction() {
  const user = await requireUser();
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));
  revalidatePath("/", "layout");
}
