import { and, asc, desc, eq, lt } from "drizzle-orm";
import type { DB } from "@/lib/db";
import { analysisSnapshots, planTasks, studyProfiles, weeklyPlans } from "@/lib/db/schema";
import { generatePlan } from "@/lib/engine/plan-generator";
import { isoDate, startOfWeek } from "@/lib/time";

/* Plan persistence (M08). DB-agnostic so the seed can build past weeks. */

export async function createPlanForWeek(db: DB, studentId: string, weekStart: Date, opts: { replace?: boolean; at?: Date } = {}) {
  const week = isoDate(weekStart);
  const [existing] = await db
    .select()
    .from(weeklyPlans)
    .where(and(eq(weeklyPlans.studentId, studentId), eq(weeklyPlans.weekStart, week)))
    .limit(1);
  if (existing && !opts.replace) return existing;

  const [snap] = await db
    .select({ report: analysisSnapshots.report })
    .from(analysisSnapshots)
    .where(and(eq(analysisSnapshots.studentId, studentId), lt(analysisSnapshots.createdAt, new Date(weekStart.getTime() + 7 * 86_400_000))))
    .orderBy(desc(analysisSnapshots.createdAt))
    .limit(1);
  if (!snap) return null;
  const [hp] = await db.select().from(studyProfiles).where(eq(studyProfiles.studentId, studentId)).limit(1);
  const draft = generatePlan(snap.report, hp?.answers ?? null, `${studentId}:${week}`);

  if (existing) await db.delete(weeklyPlans).where(eq(weeklyPlans.id, existing.id));
  const [plan] = await db
    .insert(weeklyPlans)
    .values({
      studentId,
      weekStart: week,
      focus: draft.focus,
      budgetMinutes: draft.budgetMinutes,
      targets: draft.targets,
      recommendations: draft.recommendations,
      ...(opts.at ? { createdAt: opts.at } : {}),
    })
    .returning();
  if (draft.tasks.length) await db.insert(planTasks).values(draft.tasks.map((t) => ({ ...t, planId: plan.id })));
  return plan;
}

/** This week's plan, generating it on first visit of the week. */
export async function ensureCurrentPlan(db: DB, studentId: string, now = new Date()) {
  return createPlanForWeek(db, studentId, startOfWeek(now));
}

export async function getPlanWithTasks(db: DB, planId: string) {
  const [plan] = await db.select().from(weeklyPlans).where(eq(weeklyPlans.id, planId)).limit(1);
  if (!plan) return null;
  const tasks = await db.select().from(planTasks).where(eq(planTasks.planId, planId)).orderBy(asc(planTasks.day), asc(planTasks.priority));
  return { ...plan, tasks };
}

export type PlanWithTasks = NonNullable<Awaited<ReturnType<typeof getPlanWithTasks>>>;
