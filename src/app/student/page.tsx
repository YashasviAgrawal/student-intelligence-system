import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { getStudentCore } from "@/features/students/queries";
import { firstName } from "@/lib/utils";

export default async function StudentHome() {
  const user = await requireUser("student");
  const student = await getStudentCore({ userId: user.id });
  if (!student) redirect("/login");
  if (!student.onboardedAt) redirect("/student/onboarding");
  return (
    <div className="px-5 pt-8">
      <p className="text-sm text-muted-foreground">Welcome</p>
      <h1 className="font-display text-4xl">Hi, {firstName(user.name)}</h1>
    </div>
  );
}
