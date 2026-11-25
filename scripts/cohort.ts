import "dotenv/config";
import { desc, eq } from "drizzle-orm";
import { db } from "../src/lib/db";
import { analysisSnapshots, students, users } from "../src/lib/db/schema";
async function main() {
  const rows = await db.select({ name: users.name, id: students.id }).from(students).innerJoin(users, eq(users.id, students.userId));
  for (const r of rows) {
    const [s] = await db.select({ report: analysisSnapshots.report }).from(analysisSnapshots).where(eq(analysisSnapshots.studentId, r.id)).orderBy(desc(analysisSnapshots.createdAt)).limit(1);
    if (!s) { console.log(r.name, "—"); continue; }
    const o = s.report.overall;
    console.log(r.name.padEnd(14), o.status.padEnd(9), "cur", o.current, "pred", o.predicted, "tgt", o.target, "vel", o.velocityPerWeek, "cap", s.report.capability.index, "| focus:", s.report.subjects.filter(x=>x.isFocus).map(x=>x.shortName).join(","));
  }
}
main();
