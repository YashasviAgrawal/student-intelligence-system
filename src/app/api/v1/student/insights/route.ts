import { authed, handler } from "@/lib/api/http";
import { studentInsights } from "@/lib/api/student";

export const GET = handler(async (req) => studentInsights(await authed(req, "student")));
