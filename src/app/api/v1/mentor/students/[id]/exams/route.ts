import { authed, handler, readBody } from "@/lib/api/http";
import { addExam, ExamInputSchema } from "@/features/records/service";

/** Record school exam marks; the analysis is refreshed immediately. */
export const POST = handler<{ id: string }>(async (req, { id }) => {
  const user = await authed(req, "mentor");
  const body = await readBody(req, ExamInputSchema.omit({ studentId: true }));
  return { examId: await addExam(user, { ...body, studentId: id }) };
});
