import "server-only";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { planTasks, weeklyPlans } from "@/lib/db/schema";
import { ensureCurrentPlan, getPlanWithTasks } from "./build";

export async function getCurrentPlan(studentId: string) {
  const plan = await ensureCurrentPlan(db, studentId);
  return plan ? getPlanWithTasks(db, plan.id) : null;
}

/** Completion per past week, oldest first (streaks + progress charts). */
export async function getPlanHistory(studentId: string, limit = 8) {
  const plans = await db
    .select({ id: weeklyPlans.id, weekStart: weeklyPlans.weekStart })
    .from(weeklyPlans)
    .where(eq(weeklyPlans.studentId, studentId))
    .orderBy(desc(weeklyPlans.weekStart))
    .limit(limit);
  if (!plans.length) return [];
  const tasks = await db
    .select({ planId: planTasks.planId, doneAt: planTasks.doneAt, minutes: planTasks.minutes })
    .from(planTasks)
    .where(inArray(planTasks.planId, plans.map((p) => p.id)))
    .orderBy(asc(planTasks.day));
  return plans
    .map((p) => {
      const mine = tasks.filter((t) => t.planId === p.id);
      const done = mine.filter((t) => t.doneAt).length;
      return { weekStart: p.weekStart, total: mine.length, done, rate: mine.length ? done / mine.length : 0 };
    })
    .reverse();
}

/** Consecutive past weeks (excluding the current one) with ≥ 60% of tasks done. */
export function weekStreak(history: { rate: number }[]) {
  let streak = 0;
  for (let i = history.length - 2; i >= 0; i--) {
    if (history[i].rate >= 0.6) streak++;
    else break;
  }
  return streak;
}
