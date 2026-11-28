import { authed, handler, readBody } from "@/lib/api/http";
import { AnswerSchema, saveAnswerFor } from "@/features/tests/service";

/** Autosave one answer (selection, confidence, time, flag). */
export const PUT = handler<{ id: string }>(async (req, { id }) => {
  const user = await authed(req, "student");
  await saveAnswerFor(user, id, await readBody(req, AnswerSchema));
  return { ok: true };
});
