import { authed, handler } from "@/lib/api/http";
import { notificationsFor } from "@/lib/api/student";

export const GET = handler(async (req) => notificationsFor((await authed(req, "student", "mentor")).id));
