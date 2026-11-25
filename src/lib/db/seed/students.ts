import type { DB } from "../index";
import { examResults, exams, studentSubjects, students, studyProfiles, subjects as subjectsT } from "../schema";
import type { StudyHabits } from "../../../features/students/habits";
import { rng } from "./rng";
import { STUDENTS, type SeedContext, type SeedProfile } from "./users";

/* Simulated academic histories. Each archetype has a hidden "true ability"
   per subject and a trajectory, so the analysis engine has real patterns to find. */

type Archetype = {
  base: [number, number];
  slope: number; // points per exam
  examPenalty?: number; // exam-day loss (anxiety)
  target: number;
  habits: Partial<StudyHabits>;
  aspiration: string;
};

export const ARCHETYPES: Record<SeedProfile, Archetype> = {
  topper: { base: [86, 93], slope: 0.6, target: 95, aspiration: "Science (PCM): engineering", habits: { weekdayHours: 3.5, weekendHours: 6, revision: "daily", writtenPractice: "regular", phoneDistraction: 1, examAnxiety: 2, focusSpan: "gt60", resources: ["ncert", "exemplar", "sample_papers", "own_notes"] } },
  riser: { base: [64, 76], slope: 3.6, target: 90, aspiration: "Science (PCM): engineering", habits: { weekdayHours: 2.5, weekendHours: 5, revision: "weekly", writtenPractice: "sometimes", phoneDistraction: 3, examAnxiety: 3, focusSpan: "40to60", resources: ["ncert", "youtube", "sample_papers"] } },
  struggler: { base: [44, 57], slope: 1.2, target: 70, aspiration: "Commerce", habits: { weekdayHours: 1, weekendHours: 2, revision: "rarely", writtenPractice: "rarely", phoneDistraction: 5, examAnxiety: 3, focusSpan: "lt20", sleepHours: 6, resources: ["youtube", "coaching_app"] } },
  careless: { base: [70, 79], slope: 0.4, target: 88, aspiration: "Science (PCB): medicine", habits: { weekdayHours: 2, weekendHours: 4, revision: "before_tests", writtenPractice: "sometimes", phoneDistraction: 4, examAnxiety: 2, focusSpan: "20to40", resources: ["ncert", "coaching_app"] } },
  decliner: { base: [79, 86], slope: -3.4, target: 90, aspiration: "Science (PCM): engineering", habits: { weekdayHours: 1.5, weekendHours: 3, revision: "before_tests", writtenPractice: "rarely", phoneDistraction: 4, examAnxiety: 3, focusSpan: "20to40", sleepHours: 6, resources: ["ncert", "youtube"] } },
  anxious: { base: [72, 80], slope: 1, examPenalty: 7, target: 90, aspiration: "Humanities", habits: { weekdayHours: 3, weekendHours: 5, revision: "weekly", writtenPractice: "regular", phoneDistraction: 2, examAnxiety: 5, focusSpan: "40to60", resources: ["ncert", "reference", "own_notes"] } },
  steady: { base: [72, 80], slope: 0.8, target: 85, aspiration: "Commerce", habits: { weekdayHours: 2.5, weekendHours: 4, revision: "weekly", writtenPractice: "sometimes", phoneDistraction: 2, examAnxiety: 2, focusSpan: "40to60", resources: ["ncert", "reference", "sample_papers"] } },
  new: { base: [65, 75], slope: 0, target: 85, aspiration: "Not decided yet", habits: {} },
};

const SCHOOLS = ["Delhi Public School, Bengaluru East", "Kendriya Vidyalaya No. 2, Pune", "St. Xavier's High School, Jaipur"];
const CITIES = ["Bengaluru", "Pune", "Jaipur"];

export const EXAM_PLAN = [
  { name: "Class 9 final", type: "class9_final" as const, heldOn: "2026-03-14", max: 100 },
  { name: "Unit Test 1", type: "unit_test" as const, heldOn: "2026-07-18", max: 40 },
  { name: "Half-yearly", type: "half_yearly" as const, heldOn: "2026-09-26", max: 80 },
  { name: "Unit Test 2", type: "unit_test" as const, heldOn: "2026-11-07", max: 40 },
];

/** Hidden ability per student per subject code at exam index `i` (0 = Class 9). */
export function abilityFor(name: string, profile: SeedProfile, code: string, i: number) {
  const a = ARCHETYPES[profile];
  const r = rng(`${name}:${code}:ability`);
  let base = r.range(a.base[0], a.base[1]);
  // Signature strengths/weaknesses so each student has a shape.
  const tilt: Record<string, Record<string, number>> = {
    "Aarav Mehta": { MATH: 10, SCI: -9, ENG: -6, SST: 2, HIN: 0 },
    "Ananya Gupta": { ENG: 3, HIN: 2 },
    "Kabir Singh": { MATH: -8, SCI: -4, SST: 6 },
    "Diya Nair": { SCI: 6, MATH: 4, SST: -5 },
    "Ishaan Verma": { MATH: 4, ENG: -4 },
    "Meera Joshi": { SST: 8, ENG: 6, MATH: -6 },
    "Rohan Das": { SCI: -3, HIN: 4 },
    "Sara Khan": { SCI: 6, MATH: -6, HIN: 3 },
    "Arjun Reddy": { MATH: 5, SST: -6, ENG: -3 },
    "Tara Bose": { MATH: 3, SCI: 2 },
    "Vivaan Patel": { MATH: 6, ENG: -5 },
  };
  base += tilt[name]?.[code] ?? 0;
  const slope = a.slope * (code === "MATH" && name === "Aarav Mehta" ? 0.4 : 1);
  return Math.max(25, Math.min(99, base + slope * i));
}

export async function seedStudents(db: DB, ctx: SeedContext) {
  const subs = await db.select().from(subjectsT);
  const now = new Date("2026-11-25T10:00:00+05:30");
  const created: { studentId: string; userId: string; name: string; profile: SeedProfile; mentorId: string }[] = [];

  for (const [i, s] of STUDENTS.entries()) {
    const user = ctx.students.find((u) => u.email === s.email)!;
    const mentor = ctx.mentors[s.mentor];
    const a = ARCHETYPES[s.profile];
    const r = rng(`${s.name}:profile`);
    const onboarded = s.profile !== "new";
    const schoolIdx = i % SCHOOLS.length;

    const [student] = await db
      .insert(students)
      .values({
        userId: user.id,
        mentorId: mentor.id,
        school: SCHOOLS[schoolIdx],
        section: `10-${"ABC"[i % 3]}`,
        city: CITIES[schoolIdx],
        rollNo: String(10 + i),
        guardianName: onboarded ? `${["Sunita", "Rajesh", "Anil", "Kavita", "Manoj", "Pooja"][i % 6]} ${s.name.split(" ")[1]}` : null,
        guardianPhone: onboarded ? `+91 98${String(10000000 + i * 7919).slice(0, 8)}` : null,
        targetPercentage: onboarded ? a.target : null,
        aspiration: onboarded ? a.aspiration : null,
        motivation:
          s.name === "Aarav Mehta"
            ? "I want to get into the PCM stream at my school and prepare for JEE. Science has always pulled my average down."
            : null,
        onboardedAt: onboarded ? new Date(now.getTime() - r.int(42, 70) * 86_400_000) : null,
      })
      .returning();

    for (const sub of subs) {
      const ability = abilityFor(s.name, s.profile, sub.code, 3);
      const selfRating = !onboarded
        ? null
        : s.profile === "careless" || s.profile === "decliner"
          ? ability >= 70 ? "strong" : "average" // overconfident archetypes
          : ability >= 82 ? "strong" : ability >= 62 ? "average" : "weak";
      const tgt = onboarded ? Math.min(100, Math.round(a.target + (ability >= 82 ? 3 : ability < 62 ? -4 : 0))) : null;
      await db.insert(studentSubjects).values({ studentId: student.id, subjectId: sub.id, selfRating, targetPercentage: tgt });
    }

    if (!onboarded) continue;

    const habits: StudyHabits = {
      weekdayHours: 2,
      weekendHours: 4,
      sleepHours: 7.5,
      bestTime: r.pick(["early_morning", "evening", "night"] as const),
      tuition: r.chance(0.5),
      tuitionSubjects: [],
      resources: ["ncert"],
      revision: "weekly",
      writtenPractice: "sometimes",
      focusSpan: "20to40",
      learningStyle: r.pick(["visual", "reading", "practice", "listening"] as const),
      phoneDistraction: 3,
      examAnxiety: 3,
      ...a.habits,
    };
    if (habits.tuition) habits.tuitionSubjects = ["MATH", "SCI"].slice(0, r.int(1, 2));
    await db.insert(studyProfiles).values({ studentId: student.id, answers: habits });

    for (const [ei, plan] of EXAM_PLAN.entries()) {
      const er = rng(`${s.name}:exam:${ei}`);
      const [exam] = await db
        .insert(exams)
        .values({ studentId: student.id, name: plan.name, type: plan.type, heldOn: plan.heldOn, enteredBy: ei === 0 ? user.id : mentor.id })
        .returning();
      await db.insert(examResults).values(
        subs.map((sub) => {
          const ability = abilityFor(s.name, s.profile, sub.code, ei);
          const pct = Math.max(18, Math.min(100, ability - (a.examPenalty ?? 0) + er.normal(0, 3.2)));
          return { examId: exam.id, subjectId: sub.id, marksObtained: Math.round((pct / 100) * plan.max * 2) / 2, maxMarks: plan.max };
        }),
      );
    }

    created.push({ studentId: student.id, userId: user.id, name: s.name, profile: s.profile, mentorId: mentor.id });
  }
  return created;
}

export type SeededStudent = Awaited<ReturnType<typeof seedStudents>>[number];
