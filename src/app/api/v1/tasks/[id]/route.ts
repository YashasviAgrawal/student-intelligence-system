import { z } from "zod";
import { authed, handler, readBody } from "@/lib/api/http";
import { deleteTask, toggleTask } from "@/features/planner/service";

/** Tick / untick a plan task (the student, or their mentor). */
export const PATCH = handler<{ id: string }>(async (req, { id }) => {
  const user = await authed(req, "student", "mentor");
  const { done } = await readBody(req, z.object({ done: z.boolean() }));
  await toggleTask(user, id, done);
  return { ok: true };
});

/** Mentors can remove tasks from a plan. */
export const DELETE = handler<{ id: string }>(async (req, { id }) => {
  await deleteTask(await authed(req, "mentor"), id);
  return { ok: true };
});
