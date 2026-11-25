import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/dal";
import { getRoster } from "@/features/mentor/queries";
import { RosterCard } from "@/features/mentor/components/roster-card";
import { EmptyState } from "@/components/ui/primitives";
import { UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Students" };

const FILTERS = [
  ["", "All"],
  ["off_track", "Off track"],
  ["at_risk", "At risk"],
  ["on_track", "On track"],
] as const;

export default async function MentorStudentsPage({ searchParams }: PageProps<"/mentor/students">) {
  const user = await requireUser("mentor");
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const roster = await getRoster(user.id);
  const rows = status ? roster.filter((r) => r.status === status) : roster;

  return (
    <div className="px-5 pb-8 pt-6">
      <h1 className="font-display text-[34px] leading-none">Students</h1>
      <p className="mt-2 text-[14px] text-muted-foreground">{roster.length} students, most urgent first.</p>
      <div className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 no-scrollbar">
        {FILTERS.map(([v, l]) => {
          const n = v ? roster.filter((r) => r.status === v).length : roster.length;
          return (
            <Link
              key={v}
              href={v ? `/mentor/students?status=${v}` : "/mentor/students"}
              className={cn(
                "flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition",
                status === v ? "border-foreground bg-foreground text-canvas" : "border-border bg-card text-foreground",
              )}
            >
              {l} <span className={cn("tabular", status === v ? "opacity-60" : "text-muted-foreground")}>{n}</span>
            </Link>
          );
        })}
      </div>
      <div className="mt-5 space-y-2.5 stagger">
        {rows.length ? (
          rows.map((r) => <RosterCard key={r.studentId} r={r} href={`/mentor/students/${r.studentId}`} showAlert={false} />)
        ) : (
          <EmptyState icon={<UsersRound />} title="No students here" description="Try another filter." />
        )}
      </div>
    </div>
  );
}
