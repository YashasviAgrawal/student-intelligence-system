import "server-only";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { getStudentCore } from "./queries";

/** The signed-in student's profile; sends un-onboarded students to the wizard. */
export async function requireStudent({ allowPending = false } = {}) {
  const user = await requireUser("student");
  const student = await getStudentCore({ userId: user.id });
  if (!student) redirect("/login");
  if (!allowPending && !student.onboardedAt) redirect("/student/onboarding");
  return { user, student };
}
