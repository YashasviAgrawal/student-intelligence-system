import type { Metadata } from "next";
import { StudentShell } from "./student-shell";

export const metadata: Metadata = {
  title: { default: "Home", template: "%s · Pathwise" },
  manifest: "/student.webmanifest",
};

export default function StudentLayout({ children }: LayoutProps<"/student">) {
  return <StudentShell>{children}</StudentShell>;
}
