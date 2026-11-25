import type { Metadata } from "next";
import { MentorShell } from "./mentor-shell";

export const metadata: Metadata = {
  title: { default: "Today", template: "%s · Pathwise Mentor" },
  manifest: "/mentor.webmanifest",
};

export default function MentorLayout({ children }: LayoutProps<"/mentor">) {
  return <MentorShell>{children}</MentorShell>;
}
