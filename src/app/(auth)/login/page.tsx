import { Suspense } from "react";
import type { Metadata } from "next";
import { AlertTriangle, Sparkles, Target, TrendingUp } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { Ring } from "@/components/charts/ring";
import { APP_NAME } from "@/lib/utils";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  const showDemo = process.env.NODE_ENV !== "production" || process.env.DEMO_MODE === "true";
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Brand story */}
      <section className="surface-aurora relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]" />
        <div className="relative flex items-center gap-2.5">
          <LogoMark size={34} />
          <span className="text-[17px] font-semibold tracking-[-0.02em]">{APP_NAME}</span>
        </div>

        <div className="relative mx-auto w-full max-w-md">
          <PreviewCard />
          <FloatingChip
            className="-left-12 top-[-58px] rotate-[-3deg]"
            icon={<AlertTriangle className="size-3.5" />}
            title="Fix first · Light & Optics"
            sub="7 board marks at stake"
          />
          <FloatingChip
            className="-right-8 bottom-[-30px] rotate-[2.5deg]"
            icon={<Sparkles className="size-3.5" />}
            title="Why: confident but wrong"
            sub="4 of 5 answers were misconceptions"
          />
        </div>

        <div className="relative max-w-md">
          <h1 className="font-display text-[44px] leading-[1.05] tracking-[-0.01em]">
            Know where every student stands, <em className="text-ink-muted">and why.</em>
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-muted">
            Personalised diagnostics, board-pattern intelligence and weekly targets for Class 10. Schools run it
            here; students and mentors use the mobile app.
          </p>
        </div>
      </section>

      {/* Sign in */}
      <section className="flex flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center gap-2.5 lg:hidden">
          <LogoMark size={30} />
          <span className="text-[15px] font-semibold tracking-[-0.02em]">{APP_NAME}</span>
        </div>
        <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-10 animate-fade-up">
          <h2 className="text-[28px] font-semibold tracking-[-0.03em]">Admin console</h2>
          <p className="mb-8 mt-1.5 text-[15px] text-muted-foreground">
            Sign in to manage students, mentors, curriculum and tests.
          </p>
          <Suspense>
            <LoginForm showDemo={showDemo} />
          </Suspense>
        </div>
        <p className="text-center text-xs text-faint-foreground">
          Trouble signing in? Ask your school admin to reset your password.
        </p>
      </section>
    </main>
  );
}

function PreviewCard() {
  return (
    <div className="rounded-[28px] border border-white/12 bg-white/[0.07] p-6 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.5)] backdrop-blur-xl">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-medium uppercase tracking-[0.08em] text-ink-muted">Board forecast</div>
          <div className="mt-1 font-display text-3xl">Aarav is on track</div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 text-xs font-medium ring-1 ring-inset ring-white/15">
          <span className="size-1.5 rounded-full bg-strong" /> On track
        </span>
      </div>
      <div className="mt-6 flex items-center gap-6">
        <Ring value={84} target={90} size={112} stroke={10} tone="white" track="rgb(255 255 255 / 0.14)" targetColor="#fbb315">
          <div>
            <div className="text-[26px] font-semibold leading-none tracking-[-0.03em]">84%</div>
            <div className="mt-1 text-[11px] text-ink-muted">target 90</div>
          </div>
        </Ring>
        <div className="flex-1 space-y-3">
          {[
            ["Mathematics", 91, "bg-strong"],
            ["Science", 72, "bg-average"],
            ["Social Science", 86, "bg-strong"],
            ["English", 58, "bg-weak"],
          ].map(([name, v, c]) => (
            <div key={name as string}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-ink-muted">{name}</span>
                <span className="font-medium tabular">{v}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/12">
                <div className={`h-full rounded-full ${c}`} style={{ width: `${v}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-2xl bg-white/[0.06] p-3 ring-1 ring-inset ring-white/10">
          <TrendingUp className="mb-2 size-4 text-ink-muted" />
          <div className="font-medium">+1.4 pts / week</div>
          <div className="text-ink-muted">current pace</div>
        </div>
        <div className="rounded-2xl bg-white/[0.06] p-3 ring-1 ring-inset ring-white/10">
          <Target className="mb-2 size-4 text-ink-muted" />
          <div className="font-medium">5 targets this week</div>
          <div className="text-ink-muted">3 done · 2 left</div>
        </div>
      </div>
    </div>
  );
}

function FloatingChip({
  className,
  icon,
  title,
  sub,
}: {
  className?: string;
  icon: React.ReactNode;
  title: string;
  sub: string;
}) {
  return (
    <div
      className={`absolute flex items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 text-ink shadow-[0_20px_40px_-12px_rgb(0_0_0/0.45)] ${className}`}
    >
      <span className="grid size-7 place-items-center rounded-lg bg-[oklch(0.95_0.03_277)] text-[oklch(0.45_0.2_277)]">
        {icon}
      </span>
      <div>
        <div className="text-[13px] font-semibold">{title}</div>
        <div className="text-[11px] text-[oklch(0.5_0.02_286)]">{sub}</div>
      </div>
    </div>
  );
}
