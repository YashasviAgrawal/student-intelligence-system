import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, NotebookPen, Phone } from "lucide-react";
import { AppBar } from "@/components/shells/mobile-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, ProgressBar, SectionTitle } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth/dal";
import { canActOnStudent } from "@/lib/auth/permissions";
import { getStudentCore } from "@/features/students/queries";
import { getLatestSnapshot } from "@/features/diagnostics/queries";
import { SubjectInsightCard, VerdictHero } from "@/features/diagnostics/components/insight-blocks";
import { getCurrentPlan } from "@/features/planner/queries";
import { PlanWeek, RefreshPlanButton } from "@/features/planner/components/plan-week";
import { TargetList } from "@/features/planner/components/plan-blocks";
import { AddTaskSheet, PlanReviewSheet, StudentActions } from "@/features/mentor/components/student-actions";
import { getNotes } from "@/features/mentor/queries";
import { getExamsForStudent } from "@/features/records/queries";
import { ExamHistory } from "@/features/records/components/exam-history";
import { getSettings, getSubjects } from "@/features/curriculum/queries";
import { subjectColor } from "@/features/curriculum/subject-meta";
import { addDays, now } from "@/lib/time";
import { firstName, formatDate, timeAgo } from "@/lib/utils";

const NOTE_LABEL = { session: "1:1 session", observation: "Observation", parent_call: "Parent call", nudge: "Message sent" } as const;

export default async function MentorStudentPage({ params }: PageProps<"/mentor/students/[id]">) {
  const user = await requireUser("mentor");
  const { id } = await params;
  if (!(await canActOnStudent(user, id))) notFound();
  const student = await getStudentCore({ studentId: id });
  if (!student) notFound();
  const [snap, plan, notes, exams, settings, subjects] = await Promise.all([
    getLatestSnapshot(id),
    student.onboardedAt ? getCurrentPlan(id) : null,
    getNotes(id),
    getExamsForStudent(id),
    getSettings(),
    getSubjects(),
  ]);
  const r = snap?.report;
  const subj = new Map(student.subjects.map((s) => [s.subjectId, s]));
  const monday = plan ? new Date(`${plan.weekStart}T00:00:00`) : null;
  const today = monday ? Math.min(6, Math.max(0, Math.floor((now().getTime() - monday.getTime()) / 86_400_000))) : 0;

  return (
    <div>
      <AppBar back="/mentor/students" title={student.user.name} actions={
        student.guardianPhone ? (
          <a href={`tel:${student.guardianPhone}`} className="grid size-9 place-items-center rounded-full hover:bg-muted" aria-label="Call guardian">
            <Phone className="size-[18px]" />
          </a>
        ) : null
      } />
      <div className="space-y-6 px-5 pb-10 pt-5">
        <header className="flex items-center gap-3.5">
          <Avatar name={student.user.name} size={56} />
          <div className="min-w-0">
            <h1 className="text-[20px] font-semibold tracking-[-0.02em]">{student.user.name}</h1>
            <p className="truncate text-[13px] text-muted-foreground">
              {[student.school, student.section].filter(Boolean).join(" · ")}
            </p>
            {student.aspiration && (
              <Badge size="sm" className="mt-1.5">
                {student.aspiration}
              </Badge>
            )}
          </div>
        </header>

        <StudentActions studentId={id} firstName={firstName(student.user.name)} subjects={subjects} />

        {r ? <VerdictHero report={r} compact /> : <p className="rounded-2xl border border-dashed border-border p-4 text-center text-[13px] text-muted-foreground">No analysis yet. Assign the diagnostic test.</p>}

        {r && (
          <section>
            <SectionTitle title="Focus subjects" description="Why they're weak, with evidence" />
            <div className="space-y-3">
              {r.subjects
                .filter((s) => s.isFocus)
                .sort((a, b) => (a.score ?? 0) - (b.score ?? 0))
                .slice(0, 2)
                .map((s) => (
                  <SubjectInsightCard key={s.subjectId} s={s} chapters={r.chapters} />
                ))}
            </div>
          </section>
        )}

        {plan && monday && (
          <section className="rounded-[24px] border border-border bg-card p-4 shadow-card">
            <SectionTitle
              title="This week's plan"
              description={`${formatDate(monday, true)} – ${formatDate(addDays(monday, 6), true)} · ${plan.tasks.filter((t) => t.doneAt).length}/${plan.tasks.length} done`}
            />
            <ProgressBar value={plan.tasks.filter((t) => t.doneAt).length} max={Math.max(1, plan.tasks.length)} tone="strong" className="mb-4" />
            <p className="mb-3 text-[13px] font-medium">{plan.focus}</p>
            <TargetList targets={plan.targets} report={r} />
            <div className="my-4 flex flex-wrap gap-2">
              <AddTaskSheet planId={plan.id} />
              <PlanReviewSheet planId={plan.id} note={plan.mentorNote} />
            </div>
            {plan.mentorNote && <p className="mb-4 rounded-xl bg-primary-soft/60 px-3 py-2 text-[12.5px]">Your review: {plan.mentorNote}</p>}
            <PlanWeek
              today={today}
              dates={Array.from({ length: 7 }, (_, i) => addDays(monday, i).getDate())}
              removable
              tasks={plan.tasks.map((t) => {
                const s = t.subjectId ? subj.get(t.subjectId) : null;
                return { ...t, subjectName: s?.shortName, subjectColor: s ? subjectColor(s.colorSlot) : null, byMentor: t.reason.startsWith("Added by") };
              })}
            />
            <div className="mt-4 flex justify-center">
              <RefreshPlanButton studentId={id} />
            </div>
          </section>
        )}

        <section>
          <SectionTitle title="Notes" description={notes.length ? `${notes.length} entries` : "Session notes, observations and parent calls"} />
          {notes.length ? (
            <ol className="relative space-y-3 border-l border-border pl-5">
              {notes.map(({ note, mentorName }) => (
                <li key={note.id} className="relative">
                  <span className="absolute -left-[26px] top-1.5 grid size-3 place-items-center rounded-full bg-card ring-2 ring-border-strong" />
                  <div className="flex items-center gap-2 text-[11.5px] text-muted-foreground">
                    <span className="font-medium text-foreground">{NOTE_LABEL[note.kind]}</span>· {mentorName} · {timeAgo(note.createdAt)}
                  </div>
                  <p className="mt-1 text-[13.5px] leading-relaxed">{note.body}</p>
                  {note.followUpOn && (
                    <Badge size="sm" tone={note.followUpDone ? "strong" : "average"} className="mt-1.5">
                      Follow-up {formatDate(note.followUpOn, true)} {note.followUpDone ? "· done" : ""}
                    </Badge>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className="flex items-center gap-2 rounded-2xl border border-dashed border-border p-4 text-[13px] text-muted-foreground">
              <NotebookPen className="size-4" /> No notes yet. Use “Note” above after a session.
            </p>
          )}
        </section>

        <section>
          <SectionTitle title="Exam history" />
          <ExamHistory exams={exams.slice(0, 4)} weakBelow={settings.weakBelow} strongFrom={settings.strongFrom} dense />
        </section>

        <Button asChild variant="secondary" size="lg" block>
          <Link href={`/report/${id}`}>
            <FileText /> Open printable progress report
          </Link>
        </Button>
      </div>
    </div>
  );
}
