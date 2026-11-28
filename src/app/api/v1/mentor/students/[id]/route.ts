import { authed, handler } from "@/lib/api/http";
import { mentorStudent } from "@/lib/api/mentor";

export const GET = handler<{ id: string }>(async (req, { id }) => mentorStudent(await authed(req, "mentor"), id));
