import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { planTasks, students, weeklyPlans, PLAN_TASK_KINDS } from "@/lib/db/schema";
import type { CurrentUser } from "@/lib/auth/dal";
import { assertCanActOnStudent, canActOnStudent } from "@/lib/auth/permissions";
import { ApiError } from "@/lib/api/http";
import { startOfWeek } from "@/lib/time";
import { notify } from "@/features/mentor/notify";
import { createPlanForWeek } from "./build";

/* Weekly plan mutations (M08), called by the mobile API. */

async function planOwner(planId: string) {
  const [p] = await db
    .select({ studentId: weeklyPlans.studentId, userId: students.userId })
    .from(weeklyPlans)
    .innerJoin(students, eq(students.id, weeklyPlans.studentId))
    .where(eq(weeklyPlans.id, planId))
    .limit(1);
  if (!p) throw new ApiError(404, "Plan not found");
  return p;
}

async function taskOwner(taskId: string) {
  const [t] = await db.select({ planId: planTasks.planId }).from(planTasks).where(eq(planTasks.id, taskId)).limit(1);
  if (!t) throw new ApiError(404, "Task not found");
  return planOwner(t.planId);
}

export async function toggleTask(user: CurrentUser, taskId: string, done: boolean) {
  const owner = await taskOwner(taskId);
  const allowed = user.role === "student" ? owner.userId === user.id : await canActOnStudent(user, owner.studentId);
  if (!allowed) throw new ApiError(403, "Not allowed");
  await db.update(planTasks).set({ doneAt: done ? new Date() : null }).where(eq(planTasks.id, taskId));
}

/** Rebuild this week's plan from the latest analysis. */
export async function rebuildPlan(user: CurrentUser, studentId?: string) {
  let sid = studentId;
  if (user.role === "student") {
    const [s] = await db.select({ id: students.id }).from(students).where(eq(students.userId, user.id)).limit(1);
    sid = s?.id;
  } else if (sid) await assertCanActOnStudent(user, sid);
  if (!sid) throw new ApiError(404, "Student not found");
  const plan = await createPlanForWeek(db, sid, startOfWeek(), { replace: true });
  if (!plan) throw new ApiError(409, "Take a diagnostic test first: the plan is built from it.");
  return plan.id;
}

export const TaskSchema = z.object({
  title: z.string().trim().min(3, "Give the task a short title").max(120),
  detail: z.string().trim().max(400).default(""),
  kind: z.enum(PLAN_TASK_KINDS),
  minutes: z.coerce.number().int().min(0).max(240),
  day: z.coerce.number().int().min(0).max(6),
});

export async function addTask(user: CurrentUser, planId: string, input: z.infer<typeof TaskSchema>) {
  const owner = await planOwner(planId);
  await assertCanActOnStudent(user, owner.studentId);
  const [task] = await db.insert(planTasks).values({ ...input, planId, priority: 1, reason: `Added by ${user.name}`, addedBy: user.id }).returning();
  await notify(owner.userId, { kind: "plan_updated", title: "New task from your mentor", body: input.title, href: "/plan" });
  return task.id;
}

export async function deleteTask(user: CurrentUser, taskId: string) {
  const owner = await taskOwner(taskId);
  await assertCanActOnStudent(user, owner.studentId);
  await db.delete(planTasks).where(eq(planTasks.id, taskId));
}

export async function savePlanNote(user: CurrentUser, planId: string, note: string) {
  const owner = await planOwner(planId);
  await assertCanActOnStudent(user, owner.studentId);
  const clean = note.trim().slice(0, 600);
  await db.update(weeklyPlans).set({ mentorNote: clean || null, mentorReviewedAt: new Date() }).where(eq(weeklyPlans.id, planId));
  if (clean) await notify(owner.userId, { kind: "plan_updated", title: `${user.name.split(" ")[0]} reviewed your plan`, body: clean, href: "/plan" });
}
