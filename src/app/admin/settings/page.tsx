import type { Metadata } from "next";
import { PageHeader } from "@/components/shells/page-header";
import { requireUser } from "@/lib/auth/dal";
import { getSettings } from "@/features/curriculum/queries";
import { SettingsForm } from "@/features/curriculum/components/settings-form";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireUser("admin");
  const settings = await getSettings();
  return (
    <div className="animate-fade-up">
      <PageHeader title="Settings" description="Academic calendar and the rules the analysis engine uses." />
      <SettingsForm settings={settings} />
    </div>
  );
}
