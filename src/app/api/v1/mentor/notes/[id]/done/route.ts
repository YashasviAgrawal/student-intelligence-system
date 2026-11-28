import { authed, handler } from "@/lib/api/http";
import { completeFollowUp } from "@/features/mentor/service";

export const POST = handler<{ id: string }>(async (req, { id }) => {
  await completeFollowUp(await authed(req, "mentor"), id);
  return { ok: true };
});
