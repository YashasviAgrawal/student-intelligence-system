"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import type { ActionState } from "@/lib/action-state";

/**
 * useActionState + success/error toasts. Field errors stay inline;
 * the toast only fires for whole-form outcomes.
 */
export function useFormAction(
  action: (state: ActionState, formData: FormData) => Promise<ActionState>,
  opts: { onSuccess?: (state: NonNullable<ActionState>) => void; silent?: boolean } = {},
) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const optsRef = useRef(opts);
  useEffect(() => {
    optsRef.current = opts;
  });
  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      if (!optsRef.current.silent) toast.success(state.message ?? "Saved");
      optsRef.current.onSuccess?.(state);
    } else if (state.error && !state.fieldErrors) {
      toast.error(state.error);
    }
  }, [state]);
  return [state, formAction, pending] as const;
}
