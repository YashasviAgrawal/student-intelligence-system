import { authed, handler, readBody } from "@/lib/api/http";
import { addNote, NoteSchema } from "@/features/mentor/service";

export const POST = handler<{ id: string }>(async (req, { id }) => {
  const user = await authed(req, "mentor");
  return { noteId: await addNote(user, id, await readBody(req, NoteSchema)) };
});
