"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type TabItem = { href: string; label: string; icon: LucideIcon; exact?: boolean; badge?: number };

/**
 * App-like container for the student and mentor PWAs.
 * Phone-width column, bottom tab bar, safe-area aware.
 * On desktop it renders as a centred device column so the experience is identical.
 */
export function MobileShell({
  tabs,
  hideNavOn = [],
  children,
}: {
  tabs: TabItem[];
  hideNavOn?: RegExp[];
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-canvas md:bg-[radial-gradient(1200px_600px_at_50%_-10%,var(--primary-soft),transparent),var(--canvas)]">
      <div className="relative mx-auto min-h-dvh w-full max-w-md bg-canvas md:my-0 md:border-x md:border-border md:shadow-[0_0_80px_-20px_rgb(0_0_0/0.12)]">
        <div className="pb-[calc(76px+env(safe-area-inset-bottom))]">{children}</div>
        <React.Suspense fallback={<BottomNav tabs={tabs} pathname={null} />}>
          <LiveBottomNav tabs={tabs} hideNavOn={hideNavOn} />
        </React.Suspense>
      </div>
    </div>
  );
}

function LiveBottomNav({ tabs, hideNavOn }: { tabs: TabItem[]; hideNavOn: RegExp[] }) {
  const pathname = usePathname();
  if (hideNavOn.some((r) => r.test(pathname))) return null;
  return <BottomNav tabs={tabs} pathname={pathname} />;
}

function BottomNav({ tabs, pathname }: { tabs: TabItem[]; pathname: string | null }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md border-t border-border bg-card/85 pb-safe backdrop-blur-xl backdrop-saturate-150"
      aria-label="Primary"
    >
      <ul className="grid h-[64px]" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((t) => {
          const active =
            pathname != null && (t.exact ? pathname === t.href : pathname === t.href || pathname.startsWith(`${t.href}/`));
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                className="group relative flex h-full flex-col items-center justify-center gap-1"
                aria-current={active ? "page" : undefined}
              >
                <span
                  className={cn(
                    "relative grid h-7 w-12 place-items-center rounded-full transition-all duration-200",
                    active ? "bg-primary-soft text-primary-soft-foreground" : "text-faint-foreground group-hover:text-muted-foreground",
                  )}
                >
                  <t.icon className="size-[19px]" strokeWidth={active ? 2.3 : 2} />
                  {!!t.badge && (
                    <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-weak px-1 text-[10px] font-semibold text-white ring-2 ring-card">
                      {t.badge > 9 ? "9+" : t.badge}
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    "text-[11px] font-medium tracking-[-0.005em] transition-colors",
                    active ? "text-foreground" : "text-faint-foreground",
                  )}
                >
                  {t.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Sticky top bar for inner mobile screens. */
export function AppBar({
  title,
  back,
  actions,
  className,
  transparent,
}: {
  title?: React.ReactNode;
  back?: string | true;
  actions?: React.ReactNode;
  className?: string;
  transparent?: boolean;
}) {
  const router = useRouter();
  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-14 items-center gap-2 px-3 pt-safe",
        !transparent && "border-b border-border/70 bg-canvas/80 backdrop-blur-xl",
        className,
      )}
    >
      {back ? (
        typeof back === "string" ? (
          <Link
            href={back}
            className="grid size-9 place-items-center rounded-full text-foreground transition hover:bg-muted"
            aria-label="Back"
          >
            <ChevronLeft className="size-5" />
          </Link>
        ) : (
          <button
            onClick={() => router.back()}
            className="grid size-9 place-items-center rounded-full text-foreground transition hover:bg-muted"
            aria-label="Back"
          >
            <ChevronLeft className="size-5" />
          </button>
        )
      ) : (
        <span className="w-1" />
      )}
      <div className="min-w-0 flex-1 truncate text-center text-[15px] font-semibold tracking-[-0.01em]">{title}</div>
      <div className="flex min-w-9 items-center justify-end gap-1">{actions}</div>
    </header>
  );
}
