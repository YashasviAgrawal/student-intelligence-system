import { authed, handler } from "@/lib/api/http";
import { assertCanActOnStudent } from "@/lib/auth/permissions";
import { progressFor } from "@/lib/api/student";

export const GET = handler<{ id: string }>(async (req, { id }) => {
  await assertCanActOnStudent(await authed(req, "mentor"), id);
  return progressFor(id);
});
