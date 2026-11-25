"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, Copy, KeyRound, Plus, Search, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/form";
import { useFormAction } from "@/components/ui/use-form-action";
import { cn } from "@/lib/utils";
import { assignMentorAction, createMentorAction, createStudentAction } from "../actions";

type MentorOpt = { id: string; name: string };

export function StudentFilters({ mentors }: { mentors: MentorOpt[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [, startTransition] = useTransition();

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    startTransition(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  }

  useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get("q") ?? "") !== q) setParam("q", q || null);
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const status = params.get("status") ?? "";
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
      <div className="relative w-full sm:max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or school" className="pl-9" />
      </div>
      <div className="w-full sm:w-52">
        <Select value={params.get("mentor") ?? ""} onChange={(e) => setParam("mentor", e.target.value || null)} aria-label="Filter by mentor">
          <option value="">All mentors</option>
          {mentors.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="inline-flex h-10 items-center gap-1 rounded-xl bg-muted p-1">
        {[
          ["", "All"],
          ["onboarded", "Active"],
          ["pending", "Invited"],
        ].map(([v, label]) => (
          <button
            key={v}
            onClick={() => setParam("status", v || null)}
            className={cn(
              "h-8 rounded-lg px-3 text-[13px] font-medium transition",
              status === v ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function AddStudentButton({ mentors }: { mentors: MentorOpt[] }) {
  const [open, setOpen] = useState(false);
  const [creds, setCreds] = useState<{ email: string; password: string } | null>(null);
  const [state, action, pending] = useFormAction(createStudentAction, {
    onSuccess: (s) => setCreds(s.data as { email: string; password: string }),
  });
  const fe = state?.fieldErrors ?? {};
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setCreds(null);
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <UserPlus /> Add student
        </Button>
      </DialogTrigger>
      <DialogContent
        title={creds ? "Student added" : "Add a student"}
        description={creds ? "Share these sign-in details. The password is shown only once." : "They'll complete their profile and targets in the student app."}
      >
        {creds ? (
          <Credentials {...creds} onDone={() => setOpen(false)} />
        ) : (
          <form action={action} className="grid gap-4">
            <Field label="Full name" error={fe.name}>
              <Input name="name" placeholder="e.g. Aditi Rao" required autoFocus />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Email" error={fe.email}>
                <Input name="email" type="email" placeholder="aditi@school.edu" required />
              </Field>
              <Field label="Phone" optional error={fe.phone}>
                <Input name="phone" type="tel" placeholder="+91" />
              </Field>
              <Field label="School" optional error={fe.school}>
                <Input name="school" />
              </Field>
              <Field label="Section" optional error={fe.section}>
                <Input name="section" placeholder="10-A" />
              </Field>
            </div>
            <Field label="Mentor" optional error={fe.mentorId}>
              <Select name="mentorId" defaultValue="">
                <option value="">Assign later</option>
                {mentors.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="mt-1 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={pending}>
                <Plus /> Create account
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function AddMentorButton() {
  const [open, setOpen] = useState(false);
  const [creds, setCreds] = useState<{ email: string; password: string } | null>(null);
  const [state, action, pending] = useFormAction(createMentorAction, {
    onSuccess: (s) => setCreds(s.data as { email: string; password: string }),
  });
  const fe = state?.fieldErrors ?? {};
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setCreds(null);
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <UserPlus /> Add mentor
        </Button>
      </DialogTrigger>
      <DialogContent title={creds ? "Mentor added" : "Add a mentor"} description={creds ? "Share these sign-in details. The password is shown only once." : "Mentors use the mobile app to follow their students."}>
        {creds ? (
          <Credentials {...creds} onDone={() => setOpen(false)} />
        ) : (
          <form action={action} className="grid gap-4">
            <Field label="Full name" error={fe.name}>
              <Input name="name" required autoFocus />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Email" error={fe.email}>
                <Input name="email" type="email" required />
              </Field>
              <Field label="Phone" optional error={fe.phone}>
                <Input name="phone" type="tel" placeholder="+91" />
              </Field>
            </div>
            <Field label="Role / title" optional error={fe.title}>
              <Input name="title" placeholder="e.g. Science mentor" />
            </Field>
            <div className="mt-1 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={pending}>
                <Plus /> Create account
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Credentials({ email, password, onDone }: { email: string; password: string; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  const text = `Sign in at ${typeof window !== "undefined" ? window.location.origin : ""}/login\nEmail: ${email}\nPassword: ${password}`;
  return (
    <div>
      <div className="rounded-xl border border-border bg-muted/50 p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <KeyRound className="size-3.5" /> Temporary credentials
        </div>
        <dl className="mt-3 grid grid-cols-[80px_1fr] gap-y-1.5 text-sm">
          <dt className="text-muted-foreground">Email</dt>
          <dd className="font-medium">{email}</dd>
          <dt className="text-muted-foreground">Password</dt>
          <dd className="font-mono font-medium">{password}</dd>
        </dl>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button
          variant="secondary"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            toast.success("Copied to clipboard");
          }}
        >
          {copied ? <Check /> : <Copy />} Copy details
        </Button>
        <Button onClick={onDone}>Done</Button>
      </div>
    </div>
  );
}

export function MentorAssign({ studentId, mentorId, mentors }: { studentId: string; mentorId: string | null; mentors: MentorOpt[] }) {
  const [pending, start] = useTransition();
  return (
    <Select
      value={mentorId ?? ""}
      disabled={pending}
      onChange={(e) =>
        start(async () => {
          await assignMentorAction(studentId, e.target.value || null);
          toast.success("Mentor updated");
        })
      }
      aria-label="Assign mentor"
      className="h-9"
    >
      <option value="">No mentor</option>
      {mentors.map((m) => (
        <option key={m.id} value={m.id}>
          {m.name}
        </option>
      ))}
    </Select>
  );
}
