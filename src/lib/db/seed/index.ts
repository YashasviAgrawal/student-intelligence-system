import "dotenv/config";
import { db, pool, DATABASE_URL } from "../index";
import { seedUsers } from "./users";
import { seedCurriculum } from "./curriculum";
import { seedStudents } from "./students";
import { seedQuestionBank, seedTestsAndAnalyses } from "./tests";
import { seedPlans } from "./plans";
import { seedMentorData } from "./mentor";

/* Seed runner. Each module contributes a step; steps run in dependency order.
   Run with `npm run db:seed` (or `npm run db:reset` for a clean database). */

async function main() {
  console.log(`→ Seeding ${DATABASE_URL}`);
  const ctx = await seedUsers(db);
  console.log(`  ✓ users: ${ctx.adminCount} admin, ${ctx.mentors.length} mentors, ${ctx.students.length} students`);
  const cur = await seedCurriculum(db);
  console.log(`  ✓ curriculum: ${cur.subjectCount} subjects, ${cur.chapterCount} chapters, ${cur.topicCount} topics`);
  const seeded = await seedStudents(db, ctx);
  console.log(`  ✓ students: ${seeded.length} onboarded with profiles, habits and 4 exams each`);
  const qCount = await seedQuestionBank(db);
  console.log(`  ✓ question bank: ${qCount} board-style questions`);
  const t = await seedTestsAndAnalyses(db, seeded);
  console.log(`  ✓ tests: ${t.testsMade} personalised tests (${t.open} open), ${t.snapshots} analysis snapshots`);
  const plans = await seedPlans(db, seeded);
  console.log(`  ✓ weekly plans: ${plans} (3 weeks per student)`);
  const notes = await seedMentorData(db, seeded);
  console.log(`  ✓ mentor notes: ${notes}, plus inbox notifications`);
  console.log("✓ Seed complete. Demo password for every account: demo1234");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
