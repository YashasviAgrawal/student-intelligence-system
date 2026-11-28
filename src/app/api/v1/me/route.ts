import { authed, handler } from "@/lib/api/http";
import { toApiUser } from "@/lib/api/mappers";

export const GET = handler(async (req) => ({ user: toApiUser(await authed(req, "student", "mentor")) }));
