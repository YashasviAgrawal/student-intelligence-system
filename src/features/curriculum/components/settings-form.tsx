"use client";

import { useState } from "react";
import { CalendarDays, Gauge, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";
import { useFormAction } from "@/components/ui/use-form-action";
import { updateSettingsAction } from "../actions";
import type { AppSettings } from "../settings-schema";

export function SettingsForm({ settings }: { settings: AppSettings }) {
  const [state, action, pending] = useFormAction(updateSettingsAction);
  const [weak, setWeak] = useState(settings.weakBelow);
  const [strong, setStrong] = useState(settings.strongFrom);
  const fe = state?.fieldErrors ?? {};

  return (
    <form action={action} className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <div className="space-y-5">
        <Card>
          <CardHeader icon={<CalendarDays />} title="Academic calendar" description="Used for countdowns and the weekly pace calculation." />
          <div className="grid gap-4 p-5 sm:grid-cols-3">
            <Field label="Board" error={fe.board}>
              <Input name="board" defaultValue={settings.board} required />
            </Field>
            <Field label="Academic year" error={fe.academicYear}>
              <Input name="academicYear" defaultValue={settings.academicYear} required />
            </Field>
            <Field label="Board exams begin" error={fe.boardExamDate}>
              <Input name="boardExamDate" type="date" defaultValue={settings.boardExamDate} required />
            </Field>
          </div>
        </Card>

        <Card>
          <CardHeader
            icon={<Gauge />}
            title="Performance bands"
            description="How a subject or chapter score is labelled Weak, Average or Strong."
          />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="Weak below (%)" error={fe.weakBelow}>
              <Input name="weakBelow" type="number" min={20} max={90} value={weak} onChange={(e) => setWeak(Number(e.target.value))} required />
            </Field>
            <Field label="Strong from (%)" error={fe.strongFrom}>
              <Input name="strongFrom" type="number" min={30} max={100} value={strong} onChange={(e) => setStrong(Number(e.target.value))} required />
            </Field>
            <div className="sm:col-span-2">
              <BandPreview weak={weak} strong={strong} />
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader icon={<Target />} title="On-track verdict" description="How the predicted board score is compared with the student's target." />
          <div className="grid gap-4 p-5 sm:grid-cols-3">
            <Field label="On-track tolerance (pts)" hint="Predicted ≥ target − this" error={fe.onTrackTolerance}>
              <Input name="onTrackTolerance" type="number" step="0.5" defaultValue={settings.onTrackTolerance} required />
            </Field>
            <Field label="At-risk gap (pts)" hint="Beyond this gap: off track" error={fe.atRiskGap}>
              <Input name="atRiskGap" type="number" step="0.5" defaultValue={settings.atRiskGap} required />
            </Field>
            <Field label="Focus-subject gap (pts)" hint="Subject this far below its target is a focus" error={fe.targetGapFlag}>
              <Input name="targetGapFlag" type="number" step="0.5" defaultValue={settings.targetGapFlag} required />
            </Field>
          </div>
        </Card>
      </div>

      <div className="lg:sticky lg:top-24 lg:self-start">
        <Card className="p-5">
          <h3 className="text-sm font-semibold">Apply changes</h3>
          <p className="mt-1 text-[13px] text-muted-foreground">
            New thresholds apply to every analysis generated from now on. Past snapshots keep the rules they were made with.
          </p>
          <Button type="submit" block className="mt-4" loading={pending}>
            Save settings
          </Button>
        </Card>
      </div>
    </form>
  );
}

function BandPreview({ weak, strong }: { weak: number; strong: number }) {
  const w = Math.max(0, Math.min(100, weak));
  const s = Math.max(w, Math.min(100, strong));
  return (
    <div>
      <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-full">
        <div className="h-full rounded-l-full bg-weak" style={{ width: `${w}%` }} />
        <div className="h-full bg-average" style={{ width: `${s - w}%` }} />
        <div className="h-full rounded-r-full bg-strong" style={{ width: `${100 - s}%` }} />
      </div>
      <div className="mt-2 grid grid-cols-3 text-xs">
        <span className="text-weak-ink">Weak · 0–{w - 1}%</span>
        <span className="text-center text-average-ink">Average · {w}–{s - 1}%</span>
        <span className="text-right text-strong-ink">Strong · {s}–100%</span>
      </div>
    </div>
  );
}
