/* CBSE Class 10 grade bands (percentage → grade). */
const BANDS = [
  { min: 91, grade: "A1" },
  { min: 81, grade: "A2" },
  { min: 71, grade: "B1" },
  { min: 61, grade: "B2" },
  { min: 51, grade: "C1" },
  { min: 41, grade: "C2" },
  { min: 33, grade: "D" },
  { min: 0, grade: "E" },
] as const;

export function gradeFor(pct: number) {
  return BANDS.find((b) => pct >= b.min)?.grade ?? "E";
}

export const LEVELS = [
  { min: 90, name: "Board Topper", short: "Topper" },
  { min: 80, name: "Advanced", short: "Advanced" },
  { min: 65, name: "Proficient", short: "Proficient" },
  { min: 50, name: "Developing", short: "Developing" },
  { min: 0, name: "Foundation", short: "Foundation" },
] as const;

export function levelFor(pct: number) {
  return LEVELS.find((l) => pct >= l.min) ?? LEVELS[LEVELS.length - 1];
}

export const ASPIRATIONS = [
  "Science (PCM): engineering",
  "Science (PCB): medicine",
  "Commerce",
  "Humanities",
  "Not decided yet",
] as const;
