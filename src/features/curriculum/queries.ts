import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { chapters, settings, subjects, topics, type Chapter, type Subject, type Topic } from "@/lib/db/schema";
import { DEFAULT_SETTINGS, SETTINGS_KEY, SettingsSchema, type AppSettings } from "./settings-schema";

export type ChapterWithTopics = Chapter & { topics: Topic[] };
export type SubjectTree = Subject & { chapters: ChapterWithTopics[] };

/** Full curriculum tree, ordered. Small (≈70 chapters), so one pass is cheap. */
export async function getCurriculum(): Promise<SubjectTree[]> {
  const [subs, chs, tps] = await Promise.all([
    db.select().from(subjects).orderBy(asc(subjects.order)),
    db.select().from(chapters).orderBy(asc(chapters.order)),
    db.select().from(topics).orderBy(asc(topics.order)),
  ]);
  const topicsByChapter = new Map<string, Topic[]>();
  for (const t of tps) {
    const list = topicsByChapter.get(t.chapterId) ?? [];
    list.push(t);
    topicsByChapter.set(t.chapterId, list);
  }
  return subs.map((s) => ({
    ...s,
    chapters: chs
      .filter((c) => c.subjectId === s.id)
      .map((c) => ({ ...c, topics: topicsByChapter.get(c.id) ?? [] })),
  }));
}

export async function getSubjects() {
  return db.select().from(subjects).orderBy(asc(subjects.order));
}

export async function getSubjectByCode(code: string) {
  const tree = await getCurriculum();
  return tree.find((s) => s.code === code.toUpperCase()) ?? null;
}

export async function getSettings(): Promise<AppSettings> {
  const [row] = await db.select().from(settings).where(eq(settings.key, SETTINGS_KEY)).limit(1);
  const parsed = SettingsSchema.safeParse({ ...DEFAULT_SETTINGS, ...((row?.value as object) ?? {}) });
  return parsed.success ? parsed.data : DEFAULT_SETTINGS;
}

export function weightageTotal(s: SubjectTree) {
  return s.chapters.reduce((sum, c) => sum + c.boardWeightage, 0);
}
