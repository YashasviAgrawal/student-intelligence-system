import type { Metadata } from "next";
import Link from "next/link";
import { Apple, Smartphone } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/lib/utils";

export const metadata: Metadata = { title: "Get the app" };

/** Students and mentors land here if they reach the web console. */
export default function GetTheAppPage() {
  return (
    <main className="surface-aurora grid min-h-dvh place-items-center px-6">
      <div className="max-w-md text-center animate-fade-up">
        <LogoMark size={52} className="mx-auto" />
        <h1 className="mt-6 font-display text-[40px] leading-tight">Your {APP_NAME} lives on your phone</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
          Students and mentors use the {APP_NAME} mobile app for diagnostics, weekly plans, progress and mentoring. Install it from the App Store or
          Google Play and sign in with the same email.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm ring-1 ring-inset ring-white/15">
            <Apple className="size-4" /> iOS
          </span>
          <span className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm ring-1 ring-inset ring-white/15">
            <Smartphone className="size-4" /> Android
          </span>
        </div>
        <Button asChild variant="ink" className="mt-8">
          <Link href="/login">Admin sign-in</Link>
        </Button>
      </div>
    </main>
  );
}
