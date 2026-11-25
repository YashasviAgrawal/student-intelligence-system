import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CalendarClock, CheckCircle2, Flame, Layers3, TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/shells/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { Tip } from "@/components/ui/menu";
import { requireUser } from "@/lib/auth/dal";
import { getCurriculum, getSettings, weightageTotal } from "@/features/curriculum/queries";
import { SubjectIcon, subjectColor } from "@/features/curriculum/subject-meta";
import { formatDate } from "@/lib/utils";
import { daysUntil } from "@/lib/time";

export const metadata: Metadata = { title: "Curriculum" };

export default async function CurriculumPage() {
  await requireUser("admin");
  const [tree, settings] = await Promise.all([getCurriculum(), getSettings()]);
  const chapterCount = tree.reduce((n, s) => n + s.chapters.length, 0);
  const topicCount = tree.reduce((n, s) => n + s.chapters.reduce((m, c) => m + c.topics.length, 0), 0);
  const daysLeft = daysUntil(settings.boardExamDate);

  const highStakes = tree
    .flatMap((s) => s.chapters.map((c) => ({ ...c, subject: s })))
    .sort((a, b) => b.boardWeightage - a.boardWeightage || a.name.localeCompare(b.name))
    .slice(0, 8);

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow={`${settings.board} · Class 10 · ${settings.academicYear}`}
        title="Curriculum & board blueprint"
        description="Subjects, chapters and topics with board weightage and past-paper frequency. This blueprint powers personalised tests and the Board Intelligence analysis."
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <SummaryTile icon={<CalendarClock />} label="Board exams begin" value={`${daysLeft} days`} sub={formatDate(settings.boardExamDate)} />
        <SummaryTile icon={<Layers3 />} label="Coverage" value={`${chapterCount} chapters`} sub={`${topicCount} topics across ${tree.length} subjects`} />
        <SummaryTile
          icon={<Flame />}
          label="Highest-weight chapter"
          value={`${highStakes[0]?.boardWeightage ?? 0} marks`}
          sub={highStakes[0]?.name}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 stagger">
        {tree.map((s) => {
          const total = weightageTotal(s);
          const valid = Math.abs(total - s.theoryMarks) < 0.01;
          const units = Object.entries(
            s.chapters.reduce<Record<string, number>>((acc, c) => {
              acc[c.unit] = (acc[c.unit] ?? 0) + c.boardWeightage;
              return acc;
            }, {}),
          );
          const topics = s.chapters.reduce((m, c) => m + c.topics.length, 0);
          return (
            <Link key={s.id} href={`/admin/curriculum/${s.code.toLowerCase()}`} className="group">
              <Card className="h-full p-5 transition duration-200 group-hover:-translate-y-0.5 group-hover:shadow-pop">
                <div className="flex items-start justify-between">
                  <SubjectIcon code={s.code} slot={s.colorSlot} size={42} />
                  <ArrowUpRight className="size-4 text-faint-foreground transition group-hover:text-foreground" />
                </div>
                <h3 className="mt-4 text-[15px] font-semibold tracking-[-0.01em]">{s.name}</h3>
                <p className="mt-0.5 text-[13px] text-muted-foreground">
                  {s.chapters.length} chapters · {topics} topics · {s.theoryMarks} + {s.internalMarks} marks
                </p>

                <div className="mt-5 flex h-2.5 w-full gap-[2px] overflow-hidden rounded-full">
                  {units.map(([unit, marks], i) => (
                    <Tip key={unit} content={`${unit}: ${marks} marks`}>
                      <div
                        className="h-full first:rounded-l-full last:rounded-r-full"
                        style={{
                          width: `${(marks / Math.max(total, 1)) * 100}%`,
                          background: subjectColor(s.colorSlot),
                          opacity: 1 - (i % 4) * 0.2,
                        }}
                      />
                    </Tip>
                  ))}
                </div>
                <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {units.slice(0, 4).map(([unit, marks]) => (
                    <span key={unit} className="tabular">
                      {unit} <span className="text-foreground">{marks}</span>
                    </span>
                  ))}
                  {units.length > 4 && <span>+{units.length - 4} more</span>}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                  {valid ? (
                    <Badge tone="strong" size="sm">
                      <CheckCircle2 /> Weightage {total}/{s.theoryMarks}
                    </Badge>
                  ) : (
                    <Badge tone="average" size="sm">
                      <TriangleAlert /> Weightage {total}/{s.theoryMarks}
                    </Badge>
                  )}
                  <span className="text-xs font-medium text-primary opacity-0 transition group-hover:opacity-100">
                    Open blueprint
                  </span>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      <Card className="mt-6">
        <CardHeader
          icon={<Flame />}
          title="Highest-stakes chapters"
          description="Where the most board marks sit. A weak student in one of these loses the most."
        />
        <div className="mt-4 divide-y divide-border">
          {highStakes.map((c, i) => (
            <div key={c.id} className="flex items-center gap-4 px-5 py-3">
              <span className="w-5 text-right text-xs tabular text-faint-foreground">{i + 1}</span>
              <SubjectIcon code={c.subject.code} slot={c.subject.colorSlot} size={28} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{c.name}</div>
                <div className="text-xs text-muted-foreground">
                  {c.subject.shortName} · {c.unit}
                </div>
              </div>
              <div className="hidden w-48 sm:block">
                <div className="h-1.5 rounded-full bg-muted">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${(c.boardWeightage / 30) * 100}%`, background: subjectColor(c.subject.colorSlot) }}
                  />
                </div>
              </div>
              <span className="w-16 text-right text-sm font-semibold tabular">{c.boardWeightage} marks</span>
            </div>
          ))}
        </div>
        <div className="h-2" />
      </Card>
    </div>
  );
}

function SummaryTile({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <Card className="flex items-center gap-4 p-4">
      <div className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary-soft-foreground [&_svg]:size-5">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-lg font-semibold tracking-[-0.02em]">{value}</div>
        {sub && <div className="truncate text-xs text-muted-foreground">{sub}</div>}
      </div>
    </Card>
  );
}
