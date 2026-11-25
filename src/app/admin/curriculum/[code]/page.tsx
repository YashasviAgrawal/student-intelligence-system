import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/shells/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Stat } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth/dal";
import { getSubjectByCode, weightageTotal } from "@/features/curriculum/queries";
import { SubjectIcon, subjectColor } from "@/features/curriculum/subject-meta";
import { ChapterRow } from "@/features/curriculum/components/chapter-editor";
import { pluralize } from "@/lib/utils";

export default async function SubjectBlueprintPage({ params }: PageProps<"/admin/curriculum/[code]">) {
  await requireUser("admin");
  const { code } = await params;
  const subject = await getSubjectByCode(code);
  if (!subject) notFound();

  const total = weightageTotal(subject);
  const valid = Math.abs(total - subject.theoryMarks) < 0.01;
  const maxWeight = Math.max(...subject.chapters.map((c) => c.boardWeightage), 1);
  const topics = subject.chapters.flatMap((c) => c.topics);
  const avgPyq = topics.length ? topics.reduce((s, t) => s + t.pyqFrequency, 0) / topics.length : 0;
  const color = subjectColor(subject.colorSlot);

  const units = subject.chapters.reduce<{ unit: string; chapters: typeof subject.chapters; marks: number }[]>(
    (acc, c) => {
      const u = acc.find((x) => x.unit === c.unit);
      if (u) {
        u.chapters.push(c);
        u.marks += c.boardWeightage;
      } else acc.push({ unit: c.unit, chapters: [c], marks: c.boardWeightage });
      return acc;
    },
    [],
  );

  return (
    <div className="animate-fade-up">
      <Link
        href="/admin/curriculum"
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" /> Curriculum
      </Link>
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            <SubjectIcon code={subject.code} slot={subject.colorSlot} size={40} />
            {subject.name}
          </span>
        }
        description="Expand a chapter to manage its topics. Weightage must add up to the theory paper's marks."
        actions={
          valid ? (
            <Badge tone="strong" size="lg">
              <CheckCircle2 /> Weightage balanced · {total}/{subject.theoryMarks}
            </Badge>
          ) : (
            <Badge tone="average" size="lg">
              <TriangleAlert /> Weightage {total}/{subject.theoryMarks}: adjust by {subject.theoryMarks - total}
            </Badge>
          )
        }
      />

      <Card className="mb-6 grid grid-cols-2 gap-6 p-5 md:grid-cols-4">
        <Stat label="Theory paper" value={`${subject.theoryMarks}`} sub={`+ ${subject.internalMarks} internal assessment`} />
        <Stat label="Chapters" value={subject.chapters.length} sub={`${units.length} units`} />
        <Stat label="Topics" value={topics.length} sub={`${topics.filter((t) => t.importance === "core").length} core`} />
        <Stat label="Avg. board frequency" value={`${Math.round(avgPyq * 100)}%`} sub="of recent papers per topic" />
      </Card>

      <div className="space-y-4 stagger">
        {units.map((u) => (
          <Card key={u.unit} className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-border bg-muted/30 px-5 py-3">
              <div className="flex items-center gap-2.5">
                <span className="size-2 rounded-full" style={{ background: color }} />
                <h3 className="text-sm font-semibold">{u.unit}</h3>
                <span className="text-xs text-muted-foreground">{pluralize(u.chapters.length, "chapter")}</span>
              </div>
              <span className="text-[13px] font-medium tabular">
                {u.marks} <span className="text-muted-foreground">marks</span>
              </span>
            </div>
            <div className="divide-y divide-border">
              {u.chapters.map((c) => (
                <ChapterRow key={c.id} chapter={c} maxWeight={maxWeight} color={color} />
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
