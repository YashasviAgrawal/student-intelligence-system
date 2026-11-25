"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { chapters, settings, topics, DIFFICULTIES } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/dal";
import { formObject, zodFail, type ActionState } from "@/lib/action-state";
import { SETTINGS_KEY, SettingsSchema } from "./settings-schema";

const ChapterSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2, "Name is too short").max(120),
  unit: z.string().trim().min(2).max(60),
  boardWeightage: z.coerce.number().min(0, "Can't be negative").max(80),
  difficulty: z.enum(DIFFICULTIES),
  expectedHours: z.coerce.number().min(0.5).max(80),
});

export async function updateChapterAction(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser("admin");
  const parsed = ChapterSchema.safeParse(formObject(formData));
  if (!parsed.success) return zodFail(parsed.error);
  const { id, ...values } = parsed.data;
  await db.update(chapters).set(values).where(eq(chapters.id, id));
  revalidatePath("/admin/curriculum", "layout");
  return { ok: true, message: "Chapter updated" };
}

const TopicSchema = z.object({
  id: z.string().optional(),
  chapterId: z.string().min(1),
  name: z.string().trim().min(2, "Topic name is too short").max(140),
  importance: z.enum(["core", "important", "supplementary"]),
  pyqFrequency: z.coerce.number().min(0).max(100).transform((v) => (v > 1 ? v / 100 : v)),
});

export async function saveTopicAction(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser("admin");
  const parsed = TopicSchema.safeParse(formObject(formData));
  if (!parsed.success) return zodFail(parsed.error);
  const { id, ...values } = parsed.data;
  if (id) {
    await db.update(topics).set(values).where(eq(topics.id, id));
  } else {
    const existing = await db.select({ id: topics.id }).from(topics).where(eq(topics.chapterId, values.chapterId));
    await db.insert(topics).values({ ...values, order: existing.length });
  }
  revalidatePath("/admin/curriculum", "layout");
  return { ok: true, message: id ? "Topic updated" : "Topic added" };
}

export async function deleteTopicAction(topicId: string) {
  await requireUser("admin");
  await db.delete(topics).where(eq(topics.id, topicId));
  revalidatePath("/admin/curriculum", "layout");
}

export async function updateSettingsAction(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser("admin");
  const parsed = SettingsSchema.safeParse(formObject(formData));
  if (!parsed.success) return zodFail(parsed.error);
  await db
    .insert(settings)
    .values({ key: SETTINGS_KEY, value: parsed.data })
    .onConflictDoUpdate({ target: settings.key, set: { value: parsed.data, updatedAt: new Date() } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Settings saved" };
}
