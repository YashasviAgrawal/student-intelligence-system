import { authed, handler } from "@/lib/api/http";
import { studentIdFor, testResult } from "@/features/tests/service";

export const GET = handler<{ id: string }>(async (req, { id }) => testResult(await studentIdFor((await authed(req, "student")).id), id));
