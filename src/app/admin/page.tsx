import { PageHeader } from "@/components/shells/page-header";
import { requireUser } from "@/lib/auth/dal";

export default async function AdminHome() {
  const user = await requireUser("admin");
  return <PageHeader title="Dashboard" description={`Signed in as ${user.name}`} />;
}
