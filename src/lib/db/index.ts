import { Pool } from "pg";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Add your Postgres (e.g. Neon) connection string to .env");

/** Connection string with the password masked, for logs. */
export const DATABASE_URL = url.replace(/\/\/([^:/@]+):[^@]*@/, "//$1:****@");

const globalForDb = globalThis as unknown as { __pgPool?: Pool; __db?: NodePgDatabase<typeof schema> };

export const pool = globalForDb.__pgPool ?? new Pool({ connectionString: url, max: 5 });
export const db = globalForDb.__db ?? drizzle(pool, { schema });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__pgPool = pool;
  globalForDb.__db = db;
}

export type DB = typeof db;
export { schema };
