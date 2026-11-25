import type { Metadata } from "next";
import Link from "next/link";
import { BookOpenText, Check } from "lucide-react";
import { PageHeader } from "@/components/shells/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth/dal";
import { getCurriculum } from "@/features/curriculum/queries";
import { listQuestions } from "@/features/tests/queries";
import { QuestionEditorButton, QuestionStatusToggle } from "@/features/tests/components/question-editor";
import { SubjectIcon } from "@/features/curriculum/subject-meta";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Question bank" };

const DIFF_TONE = { easy: "strong", medium: "average", hard: "weak" } as const;

export default async function QuestionBankPage({ searchParams }: PageProps<"/admin/questions">) {
  await requireUser("admin");
  const sp = await searchParams;
  const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);
  const filters = { subject: str(sp.subject), difficulty: str(sp.difficulty), skill: str(sp.skill), q: str(sp.q) };
  const [tree, rows] = await Promise.all([getCurriculum(), listQuestions(filters)]);
  const curr = tree.map((s) => ({ id: s.id, shortName: s.shortName, chapters: s.chapters.map((c) => ({ id: c.id, name: c.name })) }));
  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...filters, ...patch })) if (v) p.set(k, v);
    const s = p.toString();
    return `/admin/questions${s ? `?${s}` : ""}`;
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Question bank"
        description="Board-style questions tagged by chapter, difficulty, thinking skill and past-paper years. Wrong options carry the misconception they reveal."
        actions={<QuestionEditorButton curriculum={curr} />}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href={href({ subject: undefined })} className={cn("h-9 rounded-full border px-3.5 text-[13px] font-medium leading-9 transition", !filters.subject ? "border-foreground bg-foreground text-canvas" : "border-border bg-card")}>
          All subjects
        </Link>
        {tree.map((s) => (
          <Link key={s.id} href={href({ subject: s.code.toLowerCase() })} className={cn("flex h-9 items-center gap-2 rounded-full border pl-1 pr-3.5 text-[13px] font-medium transition", filters.subject === s.code.toLowerCase() ? "border-foreground bg-foreground text-canvas" : "border-border bg-card")}>
            <SubjectIcon code={s.code} slot={s.colorSlot} size={26} /> {s.shortName}
          </Link>
        ))}
        <div className="ml-auto flex gap-1.5">
          {(["easy", "medium", "hard"] as const).map((d) => (
            <Link key={d} href={href({ difficulty: filters.difficulty === d ? undefined : d })} className={cn("h-8 rounded-lg border px-2.5 text-xs font-medium capitalize leading-8", filters.difficulty === d ? "border-primary bg-primary-soft text-primary-soft-foreground" : "border-border bg-card text-muted-foreground")}>
              {d}
            </Link>
          ))}
          {(["remember", "understand", "apply", "analyse"] as const).map((k) => (
            <Link key={k} href={href({ skill: filters.skill === k ? undefined : k })} className={cn("hidden h-8 rounded-lg border px-2.5 text-xs font-medium capitalize leading-8 lg:block", filters.skill === k ? "border-primary bg-primary-soft text-primary-soft-foreground" : "border-border bg-card text-muted-foreground")}>
              {k}
            </Link>
          ))}
        </div>
      </div>
      <p className="mb-3 text-xs text-muted-foreground">{rows.length} questions</p>

      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={<BookOpenText />} title="No questions match" description="Clear a filter or add a new question." />
        </Card>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {rows.map(({ q, chapterName, subjectCode, subjectShort, colorSlot, stats }) => {
            const acc = stats.attempts ? Math.round((stats.correct / stats.attempts) * 100) : null;
            return (
              <Card key={q.id} className={cn("p-4", q.status === "draft" && "opacity-70")}>
                <div className="flex items-start gap-3">
                  <SubjectIcon code={subjectCode} slot={colorSlot} size={30} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <span>
                        {subjectShort} · {chapterName}
                      </span>
                    </div>
                    <p className="mt-1 whitespace-pre-line text-[14px] font-medium leading-relaxed">{q.stem}</p>
                  </div>
                  <QuestionEditorButton curriculum={curr} question={q} />
                </div>
                <ul className="mt-3 grid gap-1.5 pl-[42px] text-[13px]">
                  {q.options.map((o) => (
                    <li key={o.id} className={cn("rounded-lg px-2.5 py-1.5", o.id === q.correctOptionId ? "bg-strong-soft text-strong-ink" : "bg-muted/50")}>
                      <div className="flex items-start gap-2">
                        {o.id === q.correctOptionId ? <Check className="mt-0.5 size-3.5 shrink-0" /> : <span className="w-3.5 shrink-0 text-xs font-semibold text-muted-foreground">{o.id.toUpperCase()}</span>}
                        <span>{o.text}</span>
                      </div>
                      {o.misconception && <div className="mt-0.5 pl-5 text-[11.5px] text-muted-foreground">↳ {o.misconception}</div>}
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap items-center gap-1.5 pl-[42px]">
                  <Badge size="sm" tone={DIFF_TONE[q.difficulty]} className="capitalize">
                    {q.difficulty}
                  </Badge>
                  <Badge size="sm" className="capitalize">
                    {q.skill}
                  </Badge>
                  {q.kind !== "mcq" && (
                    <Badge size="sm" tone="info">
                      {q.kind === "assertion_reason" ? "Assertion–reason" : "Case-based"}
                    </Badge>
                  )}
                  {q.pyqYears.length > 0 && (
                    <Badge size="sm" tone="primary">
                      Boards {q.pyqYears.slice(0, 3).join(", ")}
                    </Badge>
                  )}
                  <span className="ml-auto flex items-center gap-2 text-[11.5px] text-muted-foreground">
                    {acc != null ? `${acc}% correct · ${stats.attempts} attempts` : "Not attempted yet"}
                    <QuestionStatusToggle id={q.id} status={q.status} />
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
