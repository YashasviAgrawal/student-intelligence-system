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
import { timeAgo } from "@/lib/utils";

export default async function StudentDetailPage({ params }: PageProps<"/admin/students/[id]">) {
  await requireUser("admin");
  const { id } = await params;
  const student = await getStudentCore({ studentId: id });
  if (!student) notFound();
  const [exams, mentors, settings, subjects] = await Promise.all([
    getExamsForStudent(student.id),
    listMentors(),
    getSettings(),
    getSubjects(),
  ]);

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
          <div className="flex flex-wrap gap-2">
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
          <Card>
            <CardHeader icon={<Sparkles />} title="Analysis" description="Where this student stands, why, and what's at risk." />
            <EmptyState
              title="Analysis appears after the first diagnostic"
              description="Once the student takes a diagnostic test or an exam is recorded, the engine builds their full picture."
            />
          </Card>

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
        </div>
      </div>
    </div>
  );
}
