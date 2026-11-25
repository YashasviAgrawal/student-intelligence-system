import "dotenv/config";
import { migrate } from "drizzle-orm/libsql/migrator";
import { db, DATABASE_URL } from "../src/lib/db";

async function main() {
  console.log(`→ Migrating ${DATABASE_URL}`);
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("✓ Migrations applied");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
