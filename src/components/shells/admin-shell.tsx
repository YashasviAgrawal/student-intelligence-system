"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenText,
  ClipboardList,
  FileBarChart2,
  LayoutDashboard,
  Library,
  Menu as MenuIcon,
  Search,
  Settings2,
  UserRoundCog,
  UsersRound,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Kbd } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";

const NAV = [
  { group: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true }] },
  {
    group: "People",
    items: [
      { href: "/admin/students", label: "Students", icon: UsersRound },
      { href: "/admin/mentors", label: "Mentors", icon: UserRoundCog },
    ],
  },
  {
    group: "Academics",
    items: [
      { href: "/admin/curriculum", label: "Curriculum", icon: Library },
      { href: "/admin/questions", label: "Question bank", icon: BookOpenText },
      { href: "/admin/tests", label: "Tests", icon: ClipboardList },
    ],
  },
  { group: "Insights", items: [{ href: "/admin/reports", label: "Reports", icon: FileBarChart2 }] },
];

export function AdminShell({ userSlot, children }: { userSlot: React.ReactNode; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const [lastPath, setLastPath] = React.useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Logo sub="Admin console" />
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pb-4 no-scrollbar">
        {NAV.map((section) => (
          <div key={section.group} className="mt-5 first:mt-2">
            <div className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-faint-foreground">
              {section.group}
            </div>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = isActive(item.href, "exact" in item ? item.exact : false);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "group flex h-9 items-center gap-2.5 rounded-[10px] px-2.5 text-[13.5px] font-medium transition",
                        active
                          ? "bg-card text-foreground shadow-card ring-1 ring-border"
                          : "text-muted-foreground hover:bg-card/60 hover:text-foreground",
                      )}
                    >
                      <item.icon
                        className={cn(
                          "size-[17px] transition",
                          active ? "text-primary" : "text-faint-foreground group-hover:text-muted-foreground",
                        )}
                      />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-border p-3">
        <Link
          href="/admin/settings"
          className={cn(
            "mb-2 flex h-9 items-center gap-2.5 rounded-[10px] px-2.5 text-[13.5px] font-medium transition",
            isActive("/admin/settings")
              ? "bg-card text-foreground shadow-card ring-1 ring-border"
              : "text-muted-foreground hover:bg-card/60 hover:text-foreground",
          )}
        >
          <Settings2 className={cn("size-[17px]", isActive("/admin/settings") ? "text-primary" : "text-faint-foreground")} />
          Settings
        </Link>
        {userSlot}
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-canvas">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-border bg-muted/40 lg:block">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/30 animate-fade-in" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[272px] border-r border-border bg-canvas shadow-pop animate-fade-in">
            <button
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
              aria-label="Close menu"
            >
              <X className="size-4" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-canvas/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <button
            onClick={() => setOpen(true)}
            className="grid size-9 place-items-center rounded-[10px] text-muted-foreground hover:bg-muted lg:hidden"
            aria-label="Open menu"
          >
            <MenuIcon className="size-5" />
          </button>
          <Link
            href="/admin/students"
            className="flex h-9 w-full max-w-sm items-center gap-2.5 rounded-[10px] border border-border bg-card px-3 text-[13px] text-faint-foreground shadow-xs transition hover:border-border-strong"
          >
            <Search className="size-4" />
            <span className="flex-1">Search students…</span>
            <Kbd>/</Kbd>
          </Link>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
