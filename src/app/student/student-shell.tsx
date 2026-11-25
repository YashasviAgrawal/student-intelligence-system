"use client";

import { CalendarCheck2, ClipboardCheck, House, LineChart, Sparkles } from "lucide-react";
import { MobileShell, type TabItem } from "@/components/shells/mobile-shell";

const TABS: TabItem[] = [
  { href: "/student", label: "Home", icon: House, exact: true },
  { href: "/student/insights", label: "Insights", icon: Sparkles },
  { href: "/student/tests", label: "Tests", icon: ClipboardCheck },
  { href: "/student/plan", label: "Plan", icon: CalendarCheck2 },
  { href: "/student/progress", label: "Progress", icon: LineChart },
];

const HIDE_NAV = [/^\/student\/onboarding/, /^\/student\/tests\/[^/]+\/take/];

export function StudentShell({ children }: { children: React.ReactNode }) {
  return (
    <MobileShell tabs={TABS} hideNavOn={HIDE_NAV}>
      {children}
    </MobileShell>
  );
}
