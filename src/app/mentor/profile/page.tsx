import type { Metadata } from "next";
import { LogOut, Mail, UsersRound } from "lucide-react";
import { AppBar } from "@/components/shells/mobile-shell";
import { ThemeToggle } from "@/components/shells/theme-toggle";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth/dal";
import { logoutAction } from "@/features/auth/actions";
import { getRoster } from "@/features/mentor/queries";

export const metadata: Metadata = { title: "Profile" };

export default async function MentorProfilePage() {
  const user = await requireUser("mentor");
  const roster = await getRoster(user.id);
  return (
    <div>
      <AppBar title="Profile" actions={<ThemeToggle />} />
      <div className="space-y-5 px-5 pb-8 pt-6">
        <section className="flex flex-col items-center text-center">
          <Avatar name={user.name} size={76} className="ring-4" />
          <h1 className="mt-3 text-xl font-semibold tracking-[-0.02em]">{user.name}</h1>
          <p className="text-[13px] text-muted-foreground">{user.title ?? "Mentor"}</p>
        </section>
        <section className="overflow-hidden rounded-[22px] border border-border bg-card shadow-card">
          <div className="flex items-center gap-3 border-b border-border px-4 py-3.5 text-[14px]">
            <UsersRound className="size-[18px] text-muted-foreground" /> {roster.length} students assigned
          </div>
          <div className="flex items-center gap-3 px-4 py-3.5 text-[14px] text-muted-foreground">
            <Mail className="size-[18px]" /> {user.email}
          </div>
        </section>
        <form action={logoutAction}>
          <Button variant="secondary" size="lg" block className="text-weak-ink">
            <LogOut /> Sign out
          </Button>
        </form>
      </div>
    </div>
  );
}
