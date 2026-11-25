import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

export const DATABASE_URL = process.env.DATABASE_URL ?? "file:./data/dev.db";

const globalForDb = globalThis as unknown as { __libsql?: Client; __db?: LibSQLDatabase<typeof schema> };

function makeClient() {
  const client = createClient({ url: DATABASE_URL, authToken: process.env.DATABASE_AUTH_TOKEN });
  if (DATABASE_URL.startsWith("file:")) {
    // Better concurrency for the local file DB (dev server + seed scripts).
    void client.execute("PRAGMA journal_mode = WAL;").catch(() => {});
    void client.execute("PRAGMA busy_timeout = 5000;").catch(() => {});
  }
  void client.execute("PRAGMA foreign_keys = ON;").catch(() => {});
  return client;
}

export const libsql = globalForDb.__libsql ?? makeClient();
export const db = globalForDb.__db ?? drizzle(libsql, { schema });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__libsql = libsql;
  globalForDb.__db = db;
}

export type DB = typeof db;
export { schema };
