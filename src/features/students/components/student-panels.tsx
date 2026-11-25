import { BookMarked, Clock3, Moon, Smartphone, Sparkles, Target, UserRoundCog } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { SubjectIcon } from "@/features/curriculum/subject-meta";
import { cn } from "@/lib/utils";
import { LABELS, weeklyStudyHours, type StudyHabits } from "../habits";
import type { StudentCore } from "../queries";

const ratingTone = { weak: "weak", average: "average", strong: "strong" } as const;
const ratingLabel = { weak: "Struggling", average: "Okay", strong: "Confident" } as const;

export function TargetsCard({ student }: { student: StudentCore }) {
  return (
    <Card>
      <CardHeader
        icon={<Target />}
        title="Targets & self-rating"
        description={student.targetPercentage ? `Overall target ${student.targetPercentage}%` : "Not set yet"}
      />
      <ul className="mt-3 divide-y divide-border">
        {student.subjects.map((s) => (
          <li key={s.subjectId} className="flex items-center gap-3 px-5 py-2.5">
            <SubjectIcon code={s.code} slot={s.colorSlot} size={28} />
            <span className="flex-1 truncate text-[13px] font-medium">{s.shortName}</span>
            {s.selfRating ? (
              <Badge tone={ratingTone[s.selfRating]} size="sm">
                {ratingLabel[s.selfRating]}
              </Badge>
            ) : (
              <span className="text-xs text-faint-foreground">–</span>
            )}
            <span className="w-11 text-right text-[13px] font-semibold tabular">
              {s.targetPercentage != null ? `${s.targetPercentage}%` : "–"}
            </span>
          </li>
        ))}
      </ul>
      {student.motivation && (
        <div className="mx-5 mb-5 mt-2 rounded-xl bg-muted/60 p-3 text-[13px] italic text-muted-foreground">
          “{student.motivation}”
        </div>
      )}
      {!student.motivation && <div className="h-3" />}
    </Card>
  );
}

export function HabitsCard({ habits }: { habits: StudyHabits | null }) {
  if (!habits) {
    return (
      <Card>
        <CardHeader icon={<Sparkles />} title="Study habits" description="Collected during onboarding." />
        <p className="px-5 pb-5 pt-3 text-[13px] text-muted-foreground">Not answered yet.</p>
      </Card>
    );
  }
  const flags = [
    habits.phoneDistraction >= 4 && "Phone distraction",
    habits.examAnxiety >= 4 && "Exam anxiety",
    (habits.revision === "rarely" || habits.revision === "before_tests") && "Irregular revision",
    habits.writtenPractice === "rarely" && "Little written practice",
    habits.sleepHours < 6.5 && "Short sleep",
  ].filter(Boolean) as string[];
  return (
    <Card>
      <CardHeader icon={<Sparkles />} title="Study habits" description="Self-reported in onboarding" />
      <div className="grid grid-cols-2 gap-2 px-5 pt-4 text-[13px]">
        <Mini icon={<Clock3 />} label="Self-study" value={`${weeklyStudyHours(habits)} h / week`} />
        <Mini icon={<Moon />} label="Sleep" value={`${habits.sleepHours} h`} />
        <Mini icon={<Smartphone />} label="Distraction" value={`${habits.phoneDistraction}/5`} warn={habits.phoneDistraction >= 4} />
        <Mini icon={<Sparkles />} label="Exam nerves" value={`${habits.examAnxiety}/5`} warn={habits.examAnxiety >= 4} />
        <Mini label="Revision" value={LABELS.revision[habits.revision]} />
        <Mini label="Best time" value={LABELS.bestTime[habits.bestTime]} />
      </div>
      <div className="flex flex-wrap gap-1.5 px-5 pb-5 pt-3">
        {habits.resources.map((r) => (
          <Badge key={r} size="sm">
            <BookMarked /> {LABELS.resources[r]}
          </Badge>
        ))}
        {flags.map((f) => (
          <Badge key={f} size="sm" tone="weak">
            {f}
          </Badge>
        ))}
      </div>
    </Card>
  );
}

function Mini({ icon, label, value, warn }: { icon?: React.ReactNode; label: string; value: string; warn?: boolean }) {
  return (
    <div className={cn("rounded-xl px-3 py-2", warn ? "bg-weak-soft" : "bg-muted/60")}>
      <div className="flex items-center gap-1 text-[11px] text-muted-foreground [&_svg]:size-3">
        {icon}
        {label}
      </div>
      <div className={cn("mt-0.5 font-medium", warn && "text-weak-ink")}>{value}</div>
    </div>
  );
}

export function MentorCard({ children, mentorName }: { children: React.ReactNode; mentorName?: string | null }) {
  return (
    <Card>
      <CardHeader icon={<UserRoundCog />} title="Mentor" description={mentorName ?? "Not assigned"} />
      <div className="p-5 pt-3">{children}</div>
    </Card>
  );
}
