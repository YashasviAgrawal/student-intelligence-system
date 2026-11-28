import { authed, handler } from "@/lib/api/http";
import { rebuildPlan } from "@/features/planner/service";

export const POST = handler(async (req) => ({ planId: await rebuildPlan(await authed(req, "student")) }));
