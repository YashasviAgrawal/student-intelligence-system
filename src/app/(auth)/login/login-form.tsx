"use client";

import { useActionState, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, GraduationCap, ShieldCheck, Users } from "lucide-react";
import { loginAction, type LoginState } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/form";
import { cn } from "@/lib/utils";

const DEMO = [
  { role: "Student", email: "student@demo.school", icon: GraduationCap, hint: "Mobile app" },
  { role: "Mentor", email: "mentor@demo.school", icon: Users, hint: "Mobile app" },
  { role: "Admin", email: "admin@demo.school", icon: ShieldCheck, hint: "Web panel" },
];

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
          <div className="grid grid-cols-3 gap-2">
            {DEMO.map((d) => (
              <button
                key={d.role}
                type="button"
                disabled={pending}
                onClick={() => fillDemo(d.email)}
                className={cn(
                  "group flex flex-col items-center gap-1.5 rounded-xl border border-border bg-card px-2 py-3 text-center shadow-xs transition",
                  "hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card disabled:opacity-60",
                )}
              >
                <span className="grid size-8 place-items-center rounded-lg bg-primary-soft text-primary-soft-foreground transition group-hover:bg-primary group-hover:text-primary-foreground">
                  <d.icon className="size-4" />
                </span>
                <span className="text-[13px] font-medium">{d.role}</span>
                <span className="text-[11px] text-muted-foreground">{d.hint}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
