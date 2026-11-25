import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BookMarked, ChevronRight, Clock3, LogOut, Mail, MessageCircle, PencilLine, Phone, School, Target } from "lucide-react";
import { AppBar } from "@/components/shells/mobile-shell";
import { ThemeToggle } from "@/components/shells/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth/dal";
import { logoutAction } from "@/features/auth/actions";
import { getStudentCore } from "@/features/students/queries";
import { LABELS, weeklyStudyHours } from "@/features/students/habits";
import { SubjectIcon } from "@/features/curriculum/subject-meta";
import { gradeFor } from "@/lib/grades";

export const metadata: Metadata = { title: "My profile" };

const ratingTone = { weak: "weak", average: "average", strong: "strong" } as const;
const ratingLabel = { weak: "Struggling", average: "Okay", strong: "Confident" } as const;

export default async function StudentProfilePage() {
  const user = await requireUser("student");
  const s = await getStudentCore({ userId: user.id });
  if (!s) redirect("/login");
  if (!s.onboardedAt) redirect("/student/onboarding");
  const h = s.habits;

  return (
    <div>
      <AppBar title="Profile" back="/student" actions={<ThemeToggle />} />
      <div className="space-y-5 px-5 pb-8 pt-5 stagger">
        <section className="flex flex-col items-center text-center">
          <Avatar name={user.name} size={76} className="ring-4" />
          <h1 className="mt-3 text-xl font-semibold tracking-[-0.02em]">{user.name}</h1>
          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <School className="size-3.5" />
            {[s.school, s.section && `Class ${s.section}`].filter(Boolean).join(" · ")}
          </p>
          <div className="mt-4 flex gap-2">
            <Badge tone="primary" size="lg">
              <Target /> Target {s.targetPercentage}% · {gradeFor(s.targetPercentage ?? 0)}
            </Badge>
            {s.aspiration && (
              <Badge tone="outline" size="lg">
                {s.aspiration}
              </Badge>
            )}
          </div>
        </section>

        {s.mentor && (
          <section className="rounded-[22px] border border-border bg-card p-4 shadow-card">
            <div className="mb-3 text-xs font-medium uppercase tracking-[0.08em] text-faint-foreground">Your mentor</div>
            <div className="flex items-center gap-3">
              <Avatar name={s.mentor.name} size={44} />
              <div className="min-w-0 flex-1">
                <div className="font-medium">{s.mentor.name}</div>
                <div className="text-[13px] text-muted-foreground">{s.mentor.title ?? "Mentor"}</div>
              </div>
              {s.mentor.phone && (
                <>
                  <Button asChild variant="secondary" size="icon" aria-label="Call mentor">
                    <a href={`tel:${s.mentor.phone}`}>
                      <Phone />
                    </a>
                  </Button>
                  <Button asChild variant="soft" size="icon" aria-label="Message mentor on WhatsApp">
                    <a href={`https://wa.me/${s.mentor.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">
                      <MessageCircle />
                    </a>
                  </Button>
                </>
              )}
            </div>
          </section>
        )}

        <section className="rounded-[22px] border border-border bg-card shadow-card">
          <div className="flex items-center justify-between px-4 pt-4">
            <h2 className="text-[15px] font-semibold">Subject targets</h2>
            <span className="text-xs text-muted-foreground">How you rated yourself</span>
          </div>
          <ul className="mt-2 divide-y divide-border">
            {s.subjects.map((sub) => (
              <li key={sub.subjectId} className="flex items-center gap-3 px-4 py-3">
                <SubjectIcon code={sub.code} slot={sub.colorSlot} size={34} />
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-medium">{sub.shortName}</div>
                  {sub.selfRating && (
                    <Badge tone={ratingTone[sub.selfRating]} size="sm" className="mt-1">
                      {ratingLabel[sub.selfRating]}
                    </Badge>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-[15px] font-semibold tabular">{sub.targetPercentage ?? "–"}%</div>
                  <div className="text-[11px] text-muted-foreground">target</div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {h && (
          <section className="rounded-[22px] border border-border bg-card p-4 shadow-card">
            <h2 className="mb-3 text-[15px] font-semibold">How you study</h2>
            <div className="grid grid-cols-2 gap-2.5 text-[13px]">
              <Fact icon={<Clock3 />} label="Self-study / week" value={`${weeklyStudyHours(h)} h`} />
              <Fact label="Best time" value={LABELS.bestTime[h.bestTime]} />
              <Fact label="Revision" value={LABELS.revision[h.revision]} />
              <Fact label="Focus span" value={LABELS.focusSpan[h.focusSpan]} />
              <Fact label="Phone distraction" value={`${h.phoneDistraction} / 5`} />
              <Fact label="Exam nerves" value={`${h.examAnxiety} / 5`} />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {h.resources.map((r) => (
                <Badge key={r} tone="neutral" size="sm">
                  <BookMarked /> {LABELS.resources[r]}
                </Badge>
              ))}
            </div>
          </section>
        )}

        <section className="overflow-hidden rounded-[22px] border border-border bg-card shadow-card">
          <NavRow href="/student/exams" icon={<BookMarked />} label="My exam history" />
          <NavRow href="/student/onboarding" icon={<PencilLine />} label="Update profile, targets & habits" />
          <div className="flex items-center gap-3 border-t border-border px-4 py-3.5 text-[14px] text-muted-foreground">
            <Mail className="size-[18px]" /> {user.email}
          </div>
        </section>

        <form action={logoutAction}>
          <Button variant="secondary" size="lg" block className="text-weak-ink">
            <LogOut /> Sign out
          </Button>
        </form>
      </div>
    </div>
  );
}

function Fact({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/70 px-3 py-2.5">
      <div className="flex items-center gap-1 text-[11px] text-muted-foreground [&_svg]:size-3">
        {icon}
        {label}
      </div>
      <div className="mt-0.5 font-medium">{value}</div>
    </div>
  );
}

function NavRow({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 border-b border-border px-4 py-3.5 text-[14px] font-medium transition last:border-0 hover:bg-muted/50 [&>svg:first-child]:size-[18px] [&>svg:first-child]:text-muted-foreground">
      {icon}
      <span className="flex-1">{label}</span>
      <ChevronRight className="size-4 text-faint-foreground" />
    </Link>
  );
}
