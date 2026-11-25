"use client";

import { useTransition } from "react";
import { ArrowRight, Play, RotateCcw, Sparkles } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { beginAttemptAction, startSelfTestAction } from "../actions";

export function StartSelfTestButton({
  kind,
  subjectId,
  children,
  ...props
}: { kind: "diagnostic" | "practice"; subjectId?: string } & ButtonProps) {
  const [pending, start] = useTransition();
  return (
    <Button {...props} loading={pending} onClick={() => start(() => startSelfTestAction(kind, subjectId))}>
      {children ?? (
        <>
          <Sparkles /> {kind === "diagnostic" ? "Start diagnostic" : "Practise weak areas"}
        </>
      )}
    </Button>
  );
}

export function BeginAttemptButton({ testId, resume, ...props }: { testId: string; resume?: boolean } & ButtonProps) {
  const [pending, start] = useTransition();
  return (
    <Button {...props} loading={pending} onClick={() => start(() => beginAttemptAction(testId))}>
      {resume ? (
        <>
          <RotateCcw /> Resume test
        </>
      ) : (
        <>
          <Play /> Start test <ArrowRight />
        </>
      )}
    </Button>
  );
}
