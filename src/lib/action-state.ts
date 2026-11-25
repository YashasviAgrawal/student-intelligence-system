import type { z } from "zod";

/** Uniform shape returned by every form Server Action. */
export type ActionState = {
  ok?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** Free-form payload (e.g. a generated temp password). */
  data?: Record<string, unknown>;
} | undefined;

export function zodFail(error: z.ZodError): ActionState {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return { ok: false, error: error.issues[0]?.message ?? "Please check the form.", fieldErrors };
}

export function formObject(formData: FormData) {
  const out: Record<string, FormDataEntryValue> = {};
  for (const [k, v] of formData.entries()) if (!k.startsWith("$ACTION")) out[k] = v;
  return out;
}
