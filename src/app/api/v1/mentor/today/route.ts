import { authed, handler } from "@/lib/api/http";
import { mentorToday } from "@/lib/api/mentor";

export const GET = handler(async (req) => mentorToday(await authed(req, "mentor")));
