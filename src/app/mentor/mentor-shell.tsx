"use client";

import { Bell, House, UserRound, UsersRound } from "lucide-react";
import { MobileShell, type TabItem } from "@/components/shells/mobile-shell";

const TABS: TabItem[] = [
  { href: "/mentor", label: "Today", icon: House, exact: true },
  { href: "/mentor/students", label: "Students", icon: UsersRound },
  { href: "/mentor/alerts", label: "Alerts", icon: Bell },
  { href: "/mentor/profile", label: "Profile", icon: UserRound },
];

export function MentorShell({ children }: { children: React.ReactNode }) {
  return <MobileShell tabs={TABS}>{children}</MobileShell>;
}
