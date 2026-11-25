import bcrypt from "bcryptjs";
import type { DB } from "../index";
import { users } from "../schema";

export const DEMO_PASSWORD = "demo1234";

export const MENTORS = [
  { name: "Ritika Sharma", email: "mentor@demo.school", title: "Science mentor" },
  { name: "Vikram Iyer", email: "vikram.iyer@demo.school", title: "Maths mentor" },
  { name: "Neha Kapoor", email: "neha.kapoor@demo.school", title: "Humanities mentor" },
];

/** Demo students. `profile` drives their simulated history in later seed steps. */
export const STUDENTS = [
  { name: "Aarav Mehta", email: "student@demo.school", mentor: 0, profile: "riser" },
  { name: "Ananya Gupta", email: "ananya.gupta@demo.school", mentor: 0, profile: "topper" },
  { name: "Kabir Singh", email: "kabir.singh@demo.school", mentor: 1, profile: "struggler" },
  { name: "Diya Nair", email: "diya.nair@demo.school", mentor: 0, profile: "careless" },
  { name: "Ishaan Verma", email: "ishaan.verma@demo.school", mentor: 1, profile: "decliner" },
  { name: "Meera Joshi", email: "meera.joshi@demo.school", mentor: 2, profile: "anxious" },
  { name: "Rohan Das", email: "rohan.das@demo.school", mentor: 1, profile: "steady" },
  { name: "Sara Khan", email: "sara.khan@demo.school", mentor: 2, profile: "riser" },
  { name: "Arjun Reddy", email: "arjun.reddy@demo.school", mentor: 2, profile: "struggler" },
  { name: "Tara Bose", email: "tara.bose@demo.school", mentor: 0, profile: "topper" },
  { name: "Vivaan Patel", email: "vivaan.patel@demo.school", mentor: 1, profile: "careless" },
  { name: "Zoya Ali", email: "zoya.ali@demo.school", mentor: 2, profile: "new" },
] as const;

export type SeedProfile = (typeof STUDENTS)[number]["profile"];

export async function seedUsers(db: DB) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const [admin] = await db
    .insert(users)
    .values({ name: "Priya Raman", email: "admin@demo.school", role: "admin", title: "Academic coordinator", passwordHash })
    .returning();

  const mentors = await db
    .insert(users)
    .values(MENTORS.map((m) => ({ ...m, role: "mentor" as const, passwordHash, phone: "+91 98" + randDigits(8) })))
    .returning();

  const students = await db
    .insert(users)
    .values(STUDENTS.map((s) => ({ name: s.name, email: s.email, role: "student" as const, passwordHash })))
    .returning();

  return { admin, adminCount: 1, mentors, students };
}

function randDigits(n: number) {
  let s = "";
  for (let i = 0; i < n; i++) s += Math.floor(Math.random() * 10);
  return s;
}

export type SeedContext = Awaited<ReturnType<typeof seedUsers>>;
