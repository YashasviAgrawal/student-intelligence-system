import "dotenv/config";
import { libsql, DATABASE_URL } from "../src/lib/db";

/* Drops every table in place (keeps the DB file, so a running dev server
   doesn't end up holding a deleted file). Then run migrate + seed. */
async function main() {
  console.log(`→ Resetting ${DATABASE_URL}`);
  const { rows } = await libsql.execute(
    "select name from sqlite_master where type = 'table' and name not like 'sqlite_%'",
  );
  await libsql.execute("PRAGMA foreign_keys = OFF");
  for (const r of rows) await libsql.execute(`DROP TABLE IF EXISTS "${String(r.name)}"`);
  await libsql.execute("PRAGMA foreign_keys = ON");
  console.log(`✓ Dropped ${rows.length} tables`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
