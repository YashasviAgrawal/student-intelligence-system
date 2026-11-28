import { authed, handler } from "@/lib/api/http";
import { studentIdFor, testIntro } from "@/features/tests/service";

export const GET = handler<{ id: string }>(async (req, { id }) => testIntro(await studentIdFor((await authed(req, "student")).id), id));
