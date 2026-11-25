import { requireUser } from "@/lib/auth/dal";
import { firstName } from "@/lib/utils";

export default async function MentorHome() {
  const user = await requireUser("mentor");
  return (
    <div className="px-5 pt-8">
      <p className="text-sm text-muted-foreground">Today</p>
      <h1 className="font-display text-4xl">Hi, {firstName(user.name)}</h1>
    </div>
  );
}
