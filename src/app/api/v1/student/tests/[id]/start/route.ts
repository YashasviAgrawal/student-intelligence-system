import { authed, handler } from "@/lib/api/http";
import { studentIdFor, takePayload } from "@/features/tests/service";

/** Starts the attempt (idempotent) and returns the questions + saved answers. */
export const POST = handler<{ id: string }>(async (req, { id }) => takePayload(await studentIdFor((await authed(req, "student")).id), id, true));
