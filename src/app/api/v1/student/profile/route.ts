import { authed, handler } from "@/lib/api/http";
import { studentFor } from "@/lib/api/student";
import { toProfileDTO } from "@/lib/api/mappers";

export const GET = handler(async (req) => toProfileDTO(await studentFor(await authed(req, "student"))));
