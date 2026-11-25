import type { DB } from "../index";
import { chapters, settings, subjects, topics } from "../schema";
import { CURRICULUM } from "./curriculum-data";
import { DEFAULT_SETTINGS, SETTINGS_KEY } from "../../../features/curriculum/settings-schema";

export async function seedCurriculum(db: DB) {
  await db.insert(settings).values({ key: SETTINGS_KEY, value: DEFAULT_SETTINGS });

  let chapterCount = 0;
  let topicCount = 0;
  for (const [si, s] of CURRICULUM.entries()) {
    const [subject] = await db
      .insert(subjects)
      .values({ code: s.code, name: s.name, shortName: s.shortName, colorSlot: s.colorSlot, order: si })
      .returning();
    for (const [ci, c] of s.chapters.entries()) {
      const [chapter] = await db
        .insert(chapters)
        .values({
          subjectId: subject.id,
          name: c.name,
          unit: c.unit,
          order: ci,
          boardWeightage: c.marks,
          difficulty: c.difficulty,
          expectedHours: c.hours,
        })
        .returning();
      chapterCount++;
      if (c.topics.length) {
        await db.insert(topics).values(
          c.topics.map(([name, importance, pyq], ti) => ({
            chapterId: chapter.id,
            name,
            importance,
            pyqFrequency: pyq,
            order: ti,
          })),
        );
        topicCount += c.topics.length;
      }
    }
  }
  return { subjectCount: CURRICULUM.length, chapterCount, topicCount };
}
