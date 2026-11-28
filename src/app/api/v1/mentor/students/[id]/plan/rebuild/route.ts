import { authed, handler } from "@/lib/api/http";
import { rebuildPlan } from "@/features/planner/service";

export const POST = handler<{ id: string }>(async (req, { id }) => ({ planId: await rebuildPlan(await authed(req, "mentor"), id) }));
