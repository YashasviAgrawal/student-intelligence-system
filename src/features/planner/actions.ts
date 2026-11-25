"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { planTasks, students, weeklyPlans, PLAN_TASK_KINDS } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/dal";
import { assertCanActOnStudent, canActOnStudent } from "@/lib/auth/permissions";
import type { ActionState } from "@/lib/action-state";
import { startOfWeek } from "@/lib/time";
import { notify } from "@/features/mentor/notify";
import { createPlanForWeek } from "./build";

async function planOwner(planId: string) {
  const [p] = await db
    .select({ studentId: weeklyPlans.studentId, userId: students.userId })
    .from(weeklyPlans)
    .innerJoin(students, eq(students.id, weeklyPlans.studentId))
    .where(eq(weeklyPlans.id, planId))
    .limit(1);
  if (!p) throw new Error("Plan not found");
  return p;
}

export async function toggleTaskAction(taskId: string, done: boolean) {
  const user = await requireUser("student", "mentor", "admin");
  const [t] = await db.select({ planId: planTasks.planId }).from(planTasks).where(eq(planTasks.id, taskId)).limit(1);
  if (!t) throw new Error("Task not found");
  const owner = await planOwner(t.planId);
  const allowed = user.role === "student" ? owner.userId === user.id : await canActOnStudent(user, owner.studentId);
  if (!allowed) throw new Error("Not allowed");
  await db.update(planTasks).set({ doneAt: done ? new Date() : null }).where(eq(planTasks.id, taskId));
  revalidatePath("/student", "layout");
}

/** Rebuild this week's plan from the latest analysis (keeps it fresh after a new test). */
export async function regeneratePlanAction(studentId?: string) {
  const user = await requireUser("student", "mentor", "admin");
  let sid = studentId;
  if (user.role === "student") {
    const [s] = await db.select({ id: students.id }).from(students).where(eq(students.userId, user.id)).limit(1);
    sid = s?.id;
  } else if (sid) await assertCanActOnStudent(user, sid);
  if (!sid) throw new Error("Student not found");
  await createPlanForWeek(db, sid, startOfWeek(), { replace: true });
  revalidatePath("/", "layout");
}

const TaskSchema = z.object({
  planId: z.string().min(1),
  title: z.string().trim().min(3, "Give the task a short title").max(120),
  detail: z.string().trim().max(400).default(""),
  kind: z.enum(PLAN_TASK_KINDS),
  minutes: z.coerce.number().int().min(0).max(240),
  day: z.coerce.number().int().min(0).max(6),
});

export async function addTaskAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("mentor", "admin");
  const parsed = TaskSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  const owner = await planOwner(parsed.data.planId);
  await assertCanActOnStudent(user, owner.studentId);
  await db.insert(planTasks).values({ ...parsed.data, priority: 1, reason: `Added by ${user.name}`, addedBy: user.id });
  await notify(owner.userId, { kind: "plan_updated", title: "New task from your mentor", body: parsed.data.title, href: "/student/plan" });
  revalidatePath("/", "layout");
  return { ok: true, message: "Task added to this week's plan" };
}

export async function deleteTaskAction(taskId: string) {
  const user = await requireUser("mentor", "admin");
  const [t] = await db.select({ planId: planTasks.planId }).from(planTasks).where(eq(planTasks.id, taskId)).limit(1);
  if (!t) return;
  const owner = await planOwner(t.planId);
  await assertCanActOnStudent(user, owner.studentId);
  await db.delete(planTasks).where(eq(planTasks.id, taskId));
  revalidatePath("/", "layout");
}

export async function savePlanNoteAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("mentor", "admin");
  const planId = String(formData.get("planId") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 600);
  const owner = await planOwner(planId);
  await assertCanActOnStudent(user, owner.studentId);
  await db.update(weeklyPlans).set({ mentorNote: note || null, mentorReviewedAt: new Date() }).where(eq(weeklyPlans.id, planId));
  if (note) await notify(owner.userId, { kind: "plan_updated", title: `${user.name.split(" ")[0]} reviewed your plan`, body: note, href: "/student/plan" });
  revalidatePath("/", "layout");
  return { ok: true, message: "Plan reviewed" };
}
