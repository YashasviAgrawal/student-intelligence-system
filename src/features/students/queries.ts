import "server-only";
import { and, asc, eq, ilike, isNotNull, isNull, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";
import { studentSubjects, students, studyProfiles, subjects, users } from "@/lib/db/schema";

const mentor = alias(users, "mentor");

export type StudentListFilters = { q?: string; mentorId?: string; status?: "onboarded" | "pending" };

export async function listStudents(filters: StudentListFilters = {}) {
  const conds = [];
  if (filters.q) {
    const q = `%${filters.q.trim()}%`;
    conds.push(or(ilike(users.name, q), ilike(users.email, q), ilike(students.school, q)));
  }
  if (filters.mentorId) conds.push(eq(students.mentorId, filters.mentorId));
  if (filters.status === "onboarded") conds.push(isNotNull(students.onboardedAt));
  if (filters.status === "pending") conds.push(isNull(students.onboardedAt));

  return db
    .select({
      id: students.id,
      userId: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      lastLoginAt: users.lastLoginAt,
      school: students.school,
      section: students.section,
      targetPercentage: students.targetPercentage,
      onboardedAt: students.onboardedAt,
      createdAt: students.createdAt,
      mentorId: students.mentorId,
      mentorName: mentor.name,
    })
    .from(students)
    .innerJoin(users, eq(users.id, students.userId))
    .leftJoin(mentor, eq(mentor.id, students.mentorId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(asc(users.name));
}

export type StudentListRow = Awaited<ReturnType<typeof listStudents>>[number];

export async function getStudentCore(where: { studentId?: string; userId?: string }) {
  const [row] = await db
    .select({
      student: students,
      user: { id: users.id, name: users.name, email: users.email, phone: users.phone, lastLoginAt: users.lastLoginAt },
      mentor: { id: mentor.id, name: mentor.name, email: mentor.email, phone: mentor.phone, title: mentor.title },
    })
    .from(students)
    .innerJoin(users, eq(users.id, students.userId))
    .leftJoin(mentor, eq(mentor.id, students.mentorId))
    .where(where.studentId ? eq(students.id, where.studentId) : eq(students.userId, where.userId!))
    .limit(1);
  if (!row) return null;

  const [subs, habitsRow] = await Promise.all([
    db
      .select({
        subjectId: subjects.id,
        code: subjects.code,
        name: subjects.name,
        shortName: subjects.shortName,
        colorSlot: subjects.colorSlot,
        selfRating: studentSubjects.selfRating,
        targetPercentage: studentSubjects.targetPercentage,
      })
      .from(subjects)
      .leftJoin(
        studentSubjects,
        and(eq(studentSubjects.subjectId, subjects.id), eq(studentSubjects.studentId, row.student.id)),
      )
      .orderBy(asc(subjects.order)),
    db.select().from(studyProfiles).where(eq(studyProfiles.studentId, row.student.id)).limit(1),
  ]);

  return {
    ...row.student,
    user: row.user,
    mentor: row.mentor?.id ? row.mentor : null,
    subjects: subs,
    habits: habitsRow[0]?.answers ?? null,
  };
}

export type StudentCore = NonNullable<Awaited<ReturnType<typeof getStudentCore>>>;

export async function listMentors() {
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      title: users.title,
      lastLoginAt: users.lastLoginAt,
      studentCount: sql<number>`(select count(*) from ${students} where ${students.mentorId} = ${users.id})`,
    })
    .from(users)
    .where(eq(users.role, "mentor"))
    .orderBy(asc(users.name));
  return rows.map((r) => ({ ...r, studentCount: Number(r.studentCount) }));
}
