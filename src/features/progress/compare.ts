import type { AnalysisReport } from "@/lib/engine/types";

/* "What changed since last time": diff of two analysis reports (M09). */

export function compareReports(prev: AnalysisReport | null | undefined, curr: AnalysisReport) {
  if (!prev) return null;
  const subjects = curr.subjects
    .map((s) => {
      const p = prev.subjects.find((x) => x.subjectId === s.subjectId);
      return { subjectId: s.subjectId, shortName: s.shortName, code: s.code, colorSlot: s.colorSlot, from: p?.score ?? null, to: s.score, delta: s.score != null && p?.score != null ? s.score - p.score : 0 };
    })
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  const chapters = curr.chapters
    .filter((c) => !c.estimated)
    .map((c) => {
      const p = prev.chapters.find((x) => x.chapterId === c.chapterId);
      return { chapterId: c.chapterId, name: c.name, subjectShort: c.subjectShort, from: p?.mastery ?? null, to: c.mastery, delta: p ? c.mastery - p.mastery : 0 };
    })
    .filter((c) => Math.abs(c.delta) >= 3);
  return {
    overallDelta: curr.overall.current - prev.overall.current,
    predictedDelta: curr.overall.predicted - prev.overall.predicted,
    statusChanged: prev.overall.status !== curr.overall.status ? { from: prev.overall.status, to: curr.overall.status } : null,
    subjects,
    improved: chapters.filter((c) => c.delta > 0).sort((a, b) => b.delta - a.delta).slice(0, 3),
    declined: chapters.filter((c) => c.delta < 0).sort((a, b) => a.delta - b.delta).slice(0, 3),
  };
}
