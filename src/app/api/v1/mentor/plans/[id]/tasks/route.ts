import { authed, handler, readBody } from "@/lib/api/http";
import { addTask, TaskSchema } from "@/features/planner/service";

export const POST = handler<{ id: string }>(async (req, { id }) => {
  const user = await authed(req, "mentor");
  return { taskId: await addTask(user, id, await readBody(req, TaskSchema)) };
});
