import { eq } from "drizzle-orm";
import type { DB } from "../index";
import { planTasks } from "../schema";
import { createPlanForWeek } from "../../../features/planner/build";
import { rng } from "./rng";
import type { SeededStudent } from "./students";

/* Weekly plans for the last two weeks plus the current one, with completion that
   matches each archetype's habits (drives streaks and progress charts). */

const COMPLETION: Record<string, number> = { topper: 0.92, riser: 0.8, steady: 0.72, careless: 0.55, anxious: 0.7, decliner: 0.3, struggler: 0.25 };

export async function seedPlans(db: DB, seeded: SeededStudent[]) {
  const weeks = ["2026-11-09", "2026-11-16", "2026-11-23"];
  const today = new Date("2026-11-25T12:00:00");
  let plans = 0;
  for (const s of seeded) {
    const rate = COMPLETION[s.profile] ?? 0.6;
    for (const [wi, w] of weeks.entries()) {
      const monday = new Date(`${w}T00:00:00`); // server-local, matching startOfWeek()
      const plan = await createPlanForWeek(db, s.studentId, monday, { at: monday });
      if (!plan) continue;
      plans++;
      const r = rng(`${s.name}:plan:${w}`);
      const tasks = await db.select().from(planTasks).where(eq(planTasks.planId, plan.id));
      const current = wi === weeks.length - 1;
      for (const t of tasks) {
        // In the current week only Monday/Tuesday tasks can be done so far.
        if (current && t.day > 1) continue;
        if (r.chance(current ? Math.min(0.95, rate + 0.1) : rate)) {
          const doneAt = new Date(monday.getTime() + (t.day * 24 + 19) * 3_600_000);
          if (doneAt < today) await db.update(planTasks).set({ doneAt }).where(eq(planTasks.id, t.id));
        }
      }
    }
  }
  return plans;
}
