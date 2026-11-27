import "dotenv/config";
import { pool, DATABASE_URL } from "../src/lib/db";

/* Drops every app table (and drizzle's migration log) so migrate + seed
   start from a clean database. Destructive: only run against a dev DB. */
async function main() {
  console.log(`→ Resetting ${DATABASE_URL}`);
  const { rows } = await pool.query<{ tablename: string }>("select tablename from pg_tables where schemaname = 'public'");
  for (const r of rows) await pool.query(`DROP TABLE IF EXISTS "public"."${r.tablename}" CASCADE`);
  await pool.query("DROP SCHEMA IF EXISTS drizzle CASCADE");
  console.log(`✓ Dropped ${rows.length} tables`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
