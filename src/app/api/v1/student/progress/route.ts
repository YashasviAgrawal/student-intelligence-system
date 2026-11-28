import { authed, handler } from "@/lib/api/http";
import { progressFor, studentFor } from "@/lib/api/student";

export const GET = handler(async (req) => progressFor((await studentFor(await authed(req, "student"))).id));
