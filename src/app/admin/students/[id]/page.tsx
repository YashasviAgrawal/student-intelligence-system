import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, Mail, MapPin, Phone, Sparkles, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { Avatar, EmptyState } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth/dal";
import { getStudentCore, listMentors } from "@/features/students/queries";
import { HabitsCard, MentorCard, TargetsCard } from "@/features/students/components/student-panels";
import { MentorAssign } from "@/features/students/components/admin-student-tools";
import { getExamsForStudent } from "@/features/records/queries";
import { ExamHistory } from "@/features/records/components/exam-history";
import { AddExamDialog } from "@/features/records/components/exam-entry";
import { getSettings, getSubjects } from "@/features/curriculum/queries";
import { gradeFor } from "@/lib/grades";
import { getLatestSnapshot } from "@/features/diagnostics/queries";
import { CapabilityRadar } from "@/components/charts/capability-radar";
import { EffortCheck, MarksAtRisk, PriorityMatrix, SubjectInsightCard, SwotGrid, VerdictHero } from "@/features/diagnostics/components/insight-blocks";
import { getCurrentPlan } from "@/features/planner/queries";
import { getNotes } from "@/features/mentor/queries";
import { Recommendations, TargetList } from "@/features/planner/components/plan-blocks";
import { AssignTestButton } from "@/features/tests/components/assign-test-dialog";
import { Button } from "@/components/ui/button";
import { timeAgo } from "@/lib/utils";

export default async function StudentDetailPage({ params }: PageProps<"/admin/students/[id]">) {
  await requireUser("admin");
  const { id } = await params;
  const student = await getStudentCore({ studentId: id });
  if (!student) notFound();
  const [exams, mentors, settings, subjects, snap, plan, notes] = await Promise.all([
    getExamsForStudent(student.id),
    listMentors(),
    getSettings(),
    getSubjects(),
    getLatestSnapshot(student.id),
    student.onboardedAt ? getCurrentPlan(student.id) : null,
    getNotes(student.id),
  ]);
  const report = snap?.report;

  return (
    <div className="animate-fade-up">
      <Link href="/admin/students" className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition hover:text-foreground">
        <ArrowLeft className="size-3.5" /> Students
      </Link>

      <Card className="mb-6 overflow-hidden">
        <div className="flex flex-col gap-5 p-6 md:flex-row md:items-center">
          <Avatar name={student.user.name} size={64} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-[-0.03em]">{student.user.name}</h1>
              {student.onboardedAt ? (
                <Badge tone="strong" size="sm" dot>
                  Onboarded
                </Badge>
              ) : (
                <Badge size="sm" dot>
                  Invited: profile pending
                </Badge>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
              {student.school && (
                <span className="flex items-center gap-1.5">
                  <UserRound className="size-3.5" /> {[student.school, student.section].filter(Boolean).join(" · ")}
                </span>
              )}
              {student.city && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="size-3.5" /> {student.city}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <Mail className="size-3.5" /> {student.user.email}
              </span>
              {student.guardianPhone && (
                <span className="flex items-center gap-1.5">
                  <Phone className="size-3.5" /> {student.guardianName ? `${student.guardianName}: ` : ""}
                  {student.guardianPhone}
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="secondary" size="sm">
              <Link href={`/report/${student.id}`}>
                <FileText /> Report
              </Link>
            </Button>
            <AssignTestButton students={[{ id: student.id, name: student.user.name }]} subjects={subjects} size="sm" />
            {student.targetPercentage != null && (
              <div className="rounded-xl border border-border bg-muted/40 px-4 py-2.5 text-center">
                <div className="text-[11px] text-muted-foreground">Target</div>
                <div className="text-lg font-semibold tabular">
                  {student.targetPercentage}% <span className="text-xs font-medium text-muted-foreground">{gradeFor(student.targetPercentage)}</span>
                </div>
              </div>
            )}
            <div className="rounded-xl border border-border bg-muted/40 px-4 py-2.5 text-center">
              <div className="text-[11px] text-muted-foreground">Last active</div>
              <div className="text-lg font-semibold">{student.user.lastLoginAt ? timeAgo(student.user.lastLoginAt) : "Never"}</div>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          {report ? (
            <>
              <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
                <VerdictHero report={report} compact />
                <Card className="p-5">
                  <h3 className="text-[15px] font-semibold">Is the effort enough?</h3>
                  <p className="mb-4 text-[13px] text-muted-foreground">{Math.floor(report.overall.weeksLeft)} weeks until the boards</p>
                  <EffortCheck report={report} />
                  <div className="mt-5 border-t border-border pt-4">
                    <h4 className="mb-1 text-[13px] font-semibold">Learning capability · {report.capability.index}</h4>
                    <CapabilityRadar data={report.capability.dimensions.map((d) => ({ label: d.label, score: d.score, note: d.note }))} height={200} />
                  </div>
                </Card>
              </div>
              <div>
                <h2 className="mb-3 text-[15px] font-semibold">Subjects: why strong, why weak</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {[...report.subjects]
                    .sort((a, b) => (a.isFocus === b.isFocus ? (a.score ?? 0) - (b.score ?? 0) : a.isFocus ? -1 : 1))
                    .map((s) => (
                      <SubjectInsightCard key={s.subjectId} s={s} chapters={report.chapters} />
                    ))}
                </div>
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <Card className="p-5">
                  <h3 className="text-[15px] font-semibold">Marks at risk</h3>
                  <p className="mb-4 text-[13px] text-muted-foreground">Board weightage × what isn't mastered yet</p>
                  <MarksAtRisk items={report.marksAtRisk} limit={8} />
                </Card>
                <Card className="p-5">
                  <h3 className="text-[15px] font-semibold">Board priority matrix</h3>
                  <p className="mb-4 text-[13px] text-muted-foreground">Where an hour of study is worth the most</p>
                  <PriorityMatrix priority={report.priority} />
                </Card>
              </div>
              <div>
                <h2 className="mb-3 text-[15px] font-semibold">SWOT</h2>
                <SwotGrid swot={report.swot} columns={2} />
              </div>
            </>
          ) : (
            <Card>
              <CardHeader icon={<Sparkles />} title="Analysis" description="Where this student stands, why, and what's at risk." />
              <EmptyState
                title="Analysis appears after the first diagnostic"
                description="Once the student takes a diagnostic test or an exam is recorded, the engine builds their full picture."
              />
            </Card>
          )}

          <Card>
            <CardHeader
              icon={<FileText />}
              title="Exam history"
              description="Class 9, unit tests, half-yearly and pre-boards"
              action={<AddExamDialog studentId={student.id} subjects={subjects} />}
            />
            <div className="p-5">
              <ExamHistory exams={exams} weakBelow={settings.weakBelow} strongFrom={settings.strongFrom} dense />
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <MentorCard mentorName={student.mentor ? `${student.mentor.name}${student.mentor.title ? ` · ${student.mentor.title}` : ""}` : null}>
            <MentorAssign studentId={student.id} mentorId={student.mentor?.id ?? null} mentors={mentors.map((m) => ({ id: m.id, name: m.name }))} />
          </MentorCard>
          <TargetsCard student={student} />
          <HabitsCard habits={student.habits} />
          {plan && (
            <Card className="p-5">
              <h3 className="text-[15px] font-semibold">This week's plan</h3>
              <p className="mb-3 text-[13px] text-muted-foreground">
                {plan.tasks.filter((t) => t.doneAt).length}/{plan.tasks.length} tasks done · {plan.focus}
              </p>
              <TargetList targets={plan.targets} report={report} />
              <div className="mt-4">
                <Recommendations recs={{ habits: plan.recommendations.habits.slice(0, 2), resources: plan.recommendations.resources.slice(0, 2), strategy: plan.recommendations.strategy.slice(0, 2) }} />
              </div>
            </Card>
          )}
          <Card className="p-5">
            <h3 className="text-[15px] font-semibold">Mentor notes</h3>
            {notes.length === 0 ? (
              <p className="mt-2 text-[13px] text-muted-foreground">No notes yet.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {notes.slice(0, 5).map(({ note, mentorName }) => (
                  <li key={note.id} className="border-l-2 border-border pl-3">
                    <div className="text-[11.5px] text-muted-foreground">
                      {mentorName} · {timeAgo(note.createdAt)}
                    </div>
                    <p className="text-[13px] leading-relaxed">{note.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
