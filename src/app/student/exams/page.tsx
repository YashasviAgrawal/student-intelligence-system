import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppBar } from "@/components/shells/mobile-shell";
import { requireUser } from "@/lib/auth/dal";
import { getStudentCore } from "@/features/students/queries";
import { getExamsForStudent } from "@/features/records/queries";
import { ExamHistory } from "@/features/records/components/exam-history";
import { getSettings } from "@/features/curriculum/queries";

export const metadata: Metadata = { title: "My exams" };

export default async function StudentExamsPage() {
  const user = await requireUser("student");
  const s = await getStudentCore({ userId: user.id });
  if (!s) redirect("/login");
  const [exams, settings] = await Promise.all([getExamsForStudent(s.id), getSettings()]);
  return (
    <div>
      <AppBar title="Exam history" back="/student/profile" />
      <div className="px-5 pb-8 pt-5">
        <p className="mb-4 text-[13px] text-muted-foreground">
          School exams your mentor or school has recorded. Each new exam updates your analysis.
        </p>
        <ExamHistory exams={exams} weakBelow={settings.weakBelow} strongFrom={settings.strongFrom} />
      </div>
    </div>
  );
}
