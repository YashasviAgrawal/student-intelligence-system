"use client";

import { useTransition } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { completeFollowUpAction } from "../actions";

export function FollowUpDone({ noteId }: { noteId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      onClick={() =>
        start(async () => {
          await completeFollowUpAction(noteId);
          toast.success("Follow-up done");
        })
      }
      disabled={pending}
      className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-border-strong text-transparent transition hover:border-strong hover:text-strong-ink disabled:opacity-50"
      aria-label="Mark follow-up done"
    >
      <Check className="size-4" strokeWidth={3} />
    </button>
  );
}
