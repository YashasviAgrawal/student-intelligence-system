export const APP_NAME = "Pathwise";

export function round(v: number, d = 0) {
  const f = 10 ** d;
  return Math.round(v * f) / f;
}

export function pct(v: number | null | undefined, d = 0) {
  return v == null || Number.isNaN(v) ? "–" : `${round(v, d)}%`;
}

export function signed(v: number, d = 1, suffix = "") {
  const r = round(v, d);
  if (r === 0) return `±0${suffix}`;
  return `${r > 0 ? "+" : "−"}${Math.abs(r)}${suffix}`;
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function initials(name: string) {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatDate(d: string | Date | null | undefined, short = false) {
  if (!d) return "–";
  const date = typeof d === "string" ? new Date(d.length === 10 ? `${d}T00:00:00` : d) : d;
  return short ? `${date.getDate()} ${MONTHS[date.getMonth()]}` : `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function timeAgo(d: string | Date, now = new Date()) {
  const date = typeof d === "string" ? new Date(d) : d;
  const s = Math.round((now.getTime() - date.getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.round(h / 24);
  if (days < 7) return `${days}d ago`;
  const w = Math.round(days / 7);
  if (w < 5) return `${w}w ago`;
  return formatDate(date, true);
}

export function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  if (m >= 60) return `${Math.floor(m / 60)}h ${m % 60}m`;
  if (m === 0) return `${s}s`;
  return s ? `${m}m ${s}s` : `${m}m`;
}

export function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 5 ? "Burning the midnight oil" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return d;
}

/** CBSE grade bands. */
export function gradeFor(p: number) {
  return p >= 91 ? "A1" : p >= 81 ? "A2" : p >= 71 ? "B1" : p >= 61 ? "B2" : p >= 51 ? "C1" : p >= 41 ? "C2" : p >= 33 ? "D" : "E";
}

export function hashString(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
