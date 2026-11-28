import { authed, handler } from "@/lib/api/http";
import { markAllRead } from "@/features/mentor/service";

export const POST = handler(async (req) => {
  await markAllRead((await authed(req, "student", "mentor")).id);
  return { ok: true };
});
