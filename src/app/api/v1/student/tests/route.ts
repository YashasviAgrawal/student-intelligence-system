import { z } from "zod";
import { authed, handler, readBody } from "@/lib/api/http";
import { studentTests } from "@/lib/api/student";
import { startSelfTest } from "@/features/tests/service";

export const GET = handler(async (req) => studentTests(await authed(req, "student")));

const Body = z.object({ kind: z.enum(["diagnostic", "practice"]), subjectId: z.string().optional() });

/** Self-serve: reuse an open test of this kind or build a new personalised one. */
export const POST = handler(async (req) => {
  const user = await authed(req, "student");
  const { kind, subjectId } = await readBody(req, Body);
  return { testId: await startSelfTest(user, kind, subjectId) };
});
