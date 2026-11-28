import { authed, handler } from "@/lib/api/http";
import { studentExams, studentFor } from "@/lib/api/student";

export const GET = handler(async (req) => studentExams((await studentFor(await authed(req, "student"))).id));
