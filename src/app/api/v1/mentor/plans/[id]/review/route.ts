import { z } from "zod";
import { authed, handler, readBody } from "@/lib/api/http";
import { savePlanNote } from "@/features/planner/service";

export const PUT = handler<{ id: string }>(async (req, { id }) => {
  const user = await authed(req, "mentor");
  const { note } = await readBody(req, z.object({ note: z.string().max(600) }));
  await savePlanNote(user, id, note);
  return { ok: true };
});
