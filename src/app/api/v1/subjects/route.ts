import { authed, handler } from "@/lib/api/http";
import { getSubjects } from "@/features/curriculum/queries";

export const GET = handler(async (req) => {
  await authed(req, "student", "mentor");
  return (await getSubjects()).map((s) => ({ id: s.id, code: s.code, name: s.name, shortName: s.shortName, colorSlot: s.colorSlot }));
});
