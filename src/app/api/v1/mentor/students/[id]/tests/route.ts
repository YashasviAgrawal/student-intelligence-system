import { authed, handler, readBody } from "@/lib/api/http";
import { GenerateSchema, generateTests } from "@/features/tests/service";

/** Assign a personalised test to this student. */
export const POST = handler<{ id: string }>(async (req, { id }) => {
  const user = await authed(req, "mentor");
  const body = await readBody(req, GenerateSchema.omit({ studentIds: true }));
  await generateTests(user, { ...body, studentIds: [id] });
  return { ok: true };
});
