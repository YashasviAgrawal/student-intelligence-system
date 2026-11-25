import "dotenv/config";
import { db, DATABASE_URL } from "../index";
import { seedUsers } from "./users";
import { seedCurriculum } from "./curriculum";

/* Seed runner. Each module contributes a step; steps run in dependency order.
   Run with `npm run db:seed` (or `npm run db:reset` for a clean database). */

async function main() {
  console.log(`→ Seeding ${DATABASE_URL}`);
  const ctx = await seedUsers(db);
  console.log(`  ✓ users: ${ctx.adminCount} admin, ${ctx.mentors.length} mentors, ${ctx.students.length} students`);
  const cur = await seedCurriculum(db);
  console.log(`  ✓ curriculum: ${cur.subjectCount} subjects, ${cur.chapterCount} chapters, ${cur.topicCount} topics`);
  console.log("✓ Seed complete. Demo password for every account: demo1234");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
