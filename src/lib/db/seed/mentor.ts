import type { DB } from "../index";
import { mentorNotes, notifications } from "../schema";
import type { SeededStudent } from "./students";

/* Mentor notes, follow-ups and student inbox messages (M10). */

const NOTES: Record<string, { kind: "session" | "observation" | "parent_call"; body: string; daysAgo: number; followUpIn?: number }[]> = {
  riser: [
    { kind: "session", body: "Walked through ray diagrams for concave mirrors. Still mixes up the sign convention for v. Assigned 10 mirror-formula questions.", daysAgo: 9 },
    { kind: "observation", body: "Big jump in Science unit test. The weekly plan is working; keep the Sunday revision slot.", daysAgo: 3, followUpIn: 0 },
  ],
  decliner: [
    { kind: "parent_call", body: "Spoke with father: gaming late at night on weekdays. Agreed on phone handover at 9:30 pm.", daysAgo: 6, followUpIn: 0 },
  ],
  struggler: [
    { kind: "session", body: "Basics of quadratic equations are shaky. Starting from NCERT examples before any practice sets.", daysAgo: 5, followUpIn: 1 },
  ],
  careless: [{ kind: "observation", body: "Answers fast and skips the recheck. Introduced the two-pass method for tests.", daysAgo: 4 }],
  anxious: [{ kind: "session", body: "Discussed exam nerves. Will do one timed test a week in a quiet room to build familiarity.", daysAgo: 8 }],
};

export async function seedMentorData(db: DB, seeded: SeededStudent[]) {
  const today = new Date("2026-11-25T10:00:00");
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  let notes = 0;
  for (const s of seeded) {
    for (const n of NOTES[s.profile] ?? []) {
      const at = new Date(today.getTime() - n.daysAgo * 86_400_000);
      await db.insert(mentorNotes).values({
        mentorId: s.mentorId,
        studentId: s.studentId,
        kind: n.kind,
        body: n.body,
        followUpOn: n.followUpIn != null ? iso(new Date(today.getTime() + n.followUpIn * 86_400_000)) : null,
        createdAt: at,
      });
      notes++;
    }
    await db.insert(notifications).values([
      { userId: s.userId, kind: "test_assigned", title: "New test: Weak-area practice", body: "Your mentor set a personalised practice test.", href: "/student/tests", createdAt: new Date(today.getTime() - 26 * 3_600_000) },
      { userId: s.userId, kind: "plan_ready", title: "Your plan for this week is ready", body: "Targets and tasks built from your latest analysis.", href: "/student/plan", createdAt: new Date(today.getTime() - 50 * 3_600_000), readAt: new Date(today.getTime() - 48 * 3_600_000) },
    ]);
    if (s.profile === "riser") {
      await db.insert(notifications).values({ userId: s.userId, kind: "nudge", title: "Ritika sent you a message", body: "Great jump in your Science unit test! Do the Light re-learn task before Thursday.", href: "/student/notifications", createdAt: new Date(today.getTime() - 3 * 3_600_000) });
      await db.insert(mentorNotes).values({ mentorId: s.mentorId, studentId: s.studentId, kind: "nudge", body: "Great jump in your Science unit test! Do the Light re-learn task before Thursday.", createdAt: new Date(today.getTime() - 3 * 3_600_000) });
    }
  }
  return notes;
}
