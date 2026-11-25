import type { Metadata } from "next";
import Link from "next/link";
import { BellOff, ChevronRight } from "lucide-react";
import { Avatar, EmptyState } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth/dal";
import { getRoster } from "@/features/mentor/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Alerts" };

const SEV = {
  high: { label: "Act now", cls: "bg-weak", text: "text-weak-ink" },
  medium: { label: "This week", cls: "bg-average", text: "text-average-ink" },
  low: { label: "Keep an eye on", cls: "bg-border-strong", text: "text-muted-foreground" },
} as const;

export default async function MentorAlertsPage() {
  const user = await requireUser("mentor");
  const roster = await getRoster(user.id);
  const all = roster.flatMap((r) => r.alerts.map((a) => ({ ...a, r })));

  return (
    <div className="px-5 pb-8 pt-6">
      <h1 className="font-display text-[34px] leading-none">Alerts</h1>
      <p className="mt-2 text-[14px] text-muted-foreground">Raised automatically from every new analysis, plan and test.</p>
      {all.length === 0 ? (
        <EmptyState icon={<BellOff />} title="No alerts" description="Everyone is on track and active." />
      ) : (
        (["high", "medium", "low"] as const).map((sev) => {
          const items = all.filter((a) => a.severity === sev);
          if (!items.length) return null;
          return (
            <section key={sev} className="mt-7">
              <h2 className={cn("mb-3 flex items-center gap-2 text-[13px] font-semibold", SEV[sev].text)}>
                <span className={cn("size-2 rounded-full", SEV[sev].cls)} /> {SEV[sev].label}
                <span className="font-normal text-muted-foreground">· {items.length}</span>
              </h2>
              <div className="overflow-hidden rounded-[22px] border border-border bg-card shadow-card">
                {items.map((a, i) => (
                  <Link key={i} href={`/mentor/students/${a.r.studentId}`} className="flex items-center gap-3 border-b border-border px-4 py-3.5 last:border-0 active:bg-muted/60">
                    <Avatar name={a.r.name} size={36} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-medium">
                        {a.r.name} <span className="font-normal text-muted-foreground">· {a.title}</span>
                      </div>
                      <div className="text-[12.5px] leading-relaxed text-muted-foreground">{a.detail}</div>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-faint-foreground" />
                  </Link>
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
