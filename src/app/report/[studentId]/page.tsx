import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { canActOnStudent } from "@/lib/auth/permissions";
import { getStudentCore } from "@/features/students/queries";
import { getProgressData } from "@/features/progress/queries";
import { getCurrentPlan } from "@/features/planner/queries";
import { StudentReport } from "@/features/progress/components/student-report";

export const metadata: Metadata = { title: "Progress report" };

export default async function ReportPage({ params }: PageProps<"/report/[studentId]">) {
  const user = await requireUser();
  const { studentId } = await params;
  const student = await getStudentCore({ studentId });
  if (!student) notFound();
  const allowed = user.role === "student" ? student.userId === user.id : await canActOnStudent(user, studentId);
  if (!allowed) notFound();

  const [progress, plan] = await Promise.all([getProgressData(studentId), getCurrentPlan(studentId)]);
  const back = user.role === "admin" ? `/admin/students/${studentId}` : user.role === "mentor" ? `/mentor/students/${studentId}` : "/student/progress";
  return <StudentReport student={student} progress={progress} plan={plan} backHref={back} />;
}
