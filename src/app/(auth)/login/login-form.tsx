"use client";

import { useActionState, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, ShieldCheck, Smartphone } from "lucide-react";
import { loginAction, type LoginState } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/form";
import { cn } from "@/lib/utils";

const DEMO = [{ role: "Admin", email: "admin@demo.school", icon: ShieldCheck, hint: "Academic coordinator" }];

export function LoginForm({ showDemo }: { showDemo: boolean }) {
  const params = useSearchParams();
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, undefined);
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState(state?.email ?? "");
  const pwRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  function fillDemo(e: string) {
    setEmail(e);
    if (pwRef.current) pwRef.current.value = "demo1234";
    requestAnimationFrame(() => formRef.current?.requestSubmit());
  }

  return (
    <div className="w-full">
      <form ref={formRef} action={action} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={params.get("next") ?? ""} />
        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@school.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11"
            required
          />
        </Field>
        <Field label="Password" htmlFor="password">
          <div className="relative">
            <Input
              ref={pwRef}
              id="password"
              name="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              className="h-11 pr-11"
              required
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label={show ? "Hide password" : "Show password"}
            >
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </Field>
        <FormError message={state?.error} />
        <Button type="submit" size="lg" block loading={pending} className="mt-1">
          Sign in <ArrowRight />
        </Button>
      </form>

      {showDemo && (
        <div className="mt-8">
          <div className="mb-3 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" />
            Explore with a demo account
            <div className="h-px flex-1 bg-border" />
          </div>
          <div className="grid gap-2">
            {DEMO.map((d) => (
              <button
                key={d.role}
                type="button"
                disabled={pending}
                onClick={() => fillDemo(d.email)}
                className={cn(
                  "group flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-3 text-left shadow-xs transition",
                  "hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card disabled:opacity-60",
                )}
              >
                <span className="grid size-8 place-items-center rounded-lg bg-primary-soft text-primary-soft-foreground transition group-hover:bg-primary group-hover:text-primary-foreground">
                  <d.icon className="size-4" />
                </span>
                <span className="flex-1">
                  <span className="block text-[13px] font-medium">Sign in as demo {d.role}</span>
                  <span className="block text-[11px] text-muted-foreground">{d.email} · {d.hint}</span>
                </span>
                <ArrowRight className="size-4 text-faint-foreground transition group-hover:text-foreground" />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 flex gap-3 rounded-xl border border-dashed border-border px-3.5 py-3 text-[12.5px] text-muted-foreground">
        <Smartphone className="mt-0.5 size-4 shrink-0" />
        <span>
          <span className="font-medium text-foreground">Student or mentor?</span> Sign in on the Pathwise mobile app for iOS and Android.
        </span>
      </div>
    </div>
  );
}
