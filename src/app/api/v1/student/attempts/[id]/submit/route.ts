import { authed, handler } from "@/lib/api/http";
import { submitFor } from "@/features/tests/service";

/** Grade, store, and re-run the analysis. */
export const POST = handler<{ id: string }>(async (req, { id }) => submitFor(await authed(req, "student"), id));
