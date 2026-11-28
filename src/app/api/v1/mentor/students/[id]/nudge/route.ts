import { authed, handler, readBody } from "@/lib/api/http";
import { nudge, NudgeSchema } from "@/features/mentor/service";

export const POST = handler<{ id: string }>(async (req, { id }) => {
  const user = await authed(req, "mentor");
  const { message } = await readBody(req, NudgeSchema);
  await nudge(user, id, message);
  return { ok: true };
});
