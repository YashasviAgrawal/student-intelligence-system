import { authed, handler } from "@/lib/api/http";
import { studentIdFor, takePayload } from "@/features/tests/service";

/** Resume an attempt that is already running. */
export const GET = handler<{ id: string }>(async (req, { id }) => takePayload(await studentIdFor((await authed(req, "student")).id), id));
