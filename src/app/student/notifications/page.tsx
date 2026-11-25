import type { Metadata } from "next";
import Link from "next/link";
import { BellOff, CalendarCheck2, ClipboardList, MessageCircleHeart, TriangleAlert } from "lucide-react";
import { AppBar } from "@/components/shells/mobile-shell";
import { EmptyState } from "@/components/ui/primitives";
import { requireStudent } from "@/features/students/current";
import { getNotificationsFor } from "@/features/mentor/queries";
import { MarkAllRead } from "@/features/mentor/components/mark-all-read";
import { cn, timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Notifications" };

const ICON = { nudge: MessageCircleHeart, test_assigned: ClipboardList, plan_ready: CalendarCheck2, plan_updated: CalendarCheck2, exam_added: ClipboardList, alert: TriangleAlert } as const;

export default async function NotificationsPage() {
  const { user } = await requireStudent();
  const items = await getNotificationsFor(user.id);
  const unread = items.filter((n) => !n.readAt).length;
  return (
    <div>
      <AppBar back="/student" title="Notifications" />
      <div className="px-5 pb-8 pt-4">
        {unread > 0 && <MarkAllRead />}
        {items.length === 0 ? (
          <EmptyState icon={<BellOff />} title="You're all caught up" description="Messages from your mentor, new tests and plan updates appear here." />
        ) : (
          <ul className="space-y-2.5">
            {items.map((n) => {
              const I = ICON[n.kind];
              const body = (
                <div className={cn("flex gap-3 rounded-[20px] border p-3.5 transition", n.readAt ? "border-border bg-card" : "border-primary/25 bg-primary-soft/50")}>
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", n.readAt ? "bg-muted text-muted-foreground" : "bg-primary text-primary-foreground")}>
                    <I className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2">
                      <span className="text-[14px] font-medium">{n.title}</span>
                      <span className="shrink-0 text-[11px] text-muted-foreground">{timeAgo(n.createdAt)}</span>
                    </div>
                    {n.body && <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">{n.body}</p>}
                  </div>
                </div>
              );
              return <li key={n.id}>{n.href && n.href !== "/student/notifications" ? <Link href={n.href}>{body}</Link> : body}</li>;
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
