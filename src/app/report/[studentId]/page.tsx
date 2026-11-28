import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { getStudentCore } from "@/features/students/queries";
import { getProgressData } from "@/features/progress/queries";
import { getCurrentPlan } from "@/features/planner/queries";
import { StudentReport } from "@/features/progress/components/student-report";

export const metadata: Metadata = { title: "Progress report" };

export default async function ReportPage({ params }: PageProps<"/report/[studentId]">) {
  await requireUser("admin");
  const { studentId } = await params;
  const student = await getStudentCore({ studentId });
  if (!student) notFound();

  const [progress, plan] = await Promise.all([getProgressData(studentId), getCurrentPlan(studentId)]);
  return <StudentReport student={student} progress={progress} plan={plan} backHref={`/admin/students/${studentId}`} />;
}
