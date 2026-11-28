import { authed, handler } from "@/lib/api/http";
import { mentorRoster } from "@/lib/api/mentor";

/** The mentor's students, most urgent first, with alerts. */
export const GET = handler(async (req) => mentorRoster(await authed(req, "mentor")));
