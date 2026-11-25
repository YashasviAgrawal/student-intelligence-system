import { Suspense } from "react";
import { AdminShell } from "@/components/shells/admin-shell";
import { UserMenu } from "@/components/shells/user-menu";
import { Skeleton } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth/dal";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AdminShell
      userSlot={
        <Suspense fallback={<UserSlotSkeleton />}>
          <AdminUser />
        </Suspense>
      }
    >
      {children}
    </AdminShell>
  );
}

async function AdminUser() {
  const user = await requireUser("admin");
  return <UserMenu name={user.name} email={user.email} subtitle={user.title ?? "Administrator"} />;
}

function UserSlotSkeleton() {
  return (
    <div className="flex items-center gap-2.5 p-1.5">
      <Skeleton className="size-8 rounded-full" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-2.5 w-32" />
      </div>
    </div>
  );
}
