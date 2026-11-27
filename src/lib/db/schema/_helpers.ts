import { text, timestamp } from "drizzle-orm/pg-core";

const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz";

/** Short, URL-safe random id (16 chars ≈ 82 bits). */
export function newId(prefix?: string) {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return prefix ? `${prefix}_${out}` : out;
}

export const id = (prefix?: string) =>
  text("id")
    .primaryKey()
    .$defaultFn(() => newId(prefix));

/** Millisecond-precision timestamptz, read and written as a JS Date. */
export const ts = (name: string) => timestamp(name, { mode: "date", withTimezone: true, precision: 3 });

export const createdAt = () =>
  ts("created_at")
    .notNull()
    .$defaultFn(() => new Date());

export const updatedAt = () =>
  ts("updated_at")
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date());
