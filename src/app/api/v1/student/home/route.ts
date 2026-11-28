import { authed, handler } from "@/lib/api/http";
import { studentHome } from "@/lib/api/student";

export const GET = handler(async (req) => studentHome(await authed(req, "student")));
