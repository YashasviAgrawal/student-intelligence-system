import { authed, handler } from "@/lib/api/http";
import { studentPlan } from "@/lib/api/student";

export const GET = handler(async (req) => studentPlan(await authed(req, "student")));
