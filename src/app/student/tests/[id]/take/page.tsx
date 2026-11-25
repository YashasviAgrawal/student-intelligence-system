import { notFound, redirect } from "next/navigation";
import { requireStudent } from "@/features/students/current";
import { getTestBundle } from "@/features/tests/queries";
import { TestPlayer } from "@/features/tests/components/test-player";

export default async function TakeTestPage({ params }: PageProps<"/student/tests/[id]/take">) {
  const { student } = await requireStudent();
  const { id } = await params;
  const bundle = await getTestBundle(id, student.id);
  if (!bundle) notFound();
  if (!bundle.attempt) redirect(`/student/tests/${id}`);
  if (bundle.attempt.submittedAt) redirect(`/student/tests/${id}/result`);

  const initial = Object.fromEntries(
    bundle.answers.map((a) => [
      a.questionId,
      {
        selectedOptionId: a.selectedOptionId,
        confidence: a.confidence,
        flagged: a.flagged,
        timeSpentSec: a.timeSpentSec,
        changes: a.changes,
        answeredAtSec: a.answeredAtSec,
      },
    ]),
  );

  return (
    <TestPlayer
      title={bundle.test.title}
      attemptId={bundle.attempt.id}
      startedAt={bundle.attempt.startedAt.getTime()}
      deadlineAt={bundle.attempt.deadlineAt.getTime()}
      questions={bundle.questions.map((q) => ({
        id: q.id,
        stem: q.stem,
        kind: q.kind,
        options: q.options,
        difficulty: q.difficulty,
        chapterName: q.chapterName,
        subjectCode: q.subjectCode,
        subjectShort: q.subjectShort,
        colorSlot: q.colorSlot,
        pyqYears: q.pyqYears,
      }))}
      initial={initial}
    />
  );
}
