/* Time helpers. Server components call these at request time (after the
   session read), so they never run during prerender. */

export const DAY_MS = 86_400_000;

export function daysUntil(date: string | Date, from: Date = new Date()) {
  const t = typeof date === "string" ? new Date(date) : date;
  return Math.max(0, Math.ceil((t.getTime() - from.getTime()) / DAY_MS));
}

export function weeksUntil(date: string | Date, from: Date = new Date()) {
  return Math.max(0, daysUntil(date, from) / 7);
}

/** Monday 00:00 (local) of the week containing `d`. */
export function startOfWeek(d: Date = new Date()) {
  const x = new Date(d);
  const day = (x.getDay() + 6) % 7; // Mon=0
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - day);
  return x;
}

export function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function isoDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function now() {
  return new Date();
}
