import { View } from "react-native";
import { FileText } from "lucide-react-native";
import type { ExamDTO } from "@contracts";
import { useTheme } from "@/theme";
import { Badge, Card, EmptyState, Row } from "@/ui/core";
import { SubjectDot } from "@/ui/surfaces";
import { T } from "@/ui/Text";
import { formatDate, round } from "@/lib/format";

/** Exam timeline with change vs the previous exam. */
export function ExamList({ exams, limit }: { exams: ExamDTO[]; limit?: number }) {
  const { c } = useTheme();
  if (!exams.length) return <EmptyState icon={FileText} title="No exams recorded yet" body="Unit tests, half-yearly and pre-board marks build the progress timeline." />;
  const tone = (p: number): "strong" | "average" | "weak" => (p >= 80 ? "strong" : p >= 60 ? "average" : "weak");
  const list = limit ? exams.slice(0, limit) : exams;
  return (
    <View style={{ gap: 10 }}>
      {list.map((e, i) => {
        const prev = exams[i + 1];
        const delta = prev?.average != null && e.average != null ? e.average - prev.average : null;
        return (
          <Card key={e.id}>
            <Row style={{ alignItems: "flex-start" }}>
              <View style={{ flex: 1, gap: 4 }}>
                <T variant="headline" style={{ fontSize: 15 }}>
                  {e.name}
                </T>
                <Row gap={8}>
                  <Badge label={e.typeLabel} size="sm" />
                  <T variant="caption" tone="muted">
                    {formatDate(e.heldOn)}
                  </T>
                </Row>
              </View>
              {e.average != null ? (
                <View style={{ alignItems: "flex-end" }}>
                  <T variant="headline" tone={tone(e.average)} tabular style={{ fontSize: 18 }}>
                    {round(e.average)}%
                  </T>
                  {delta != null ? (
                    <T variant="caption" tone={delta >= 0 ? "strong" : "weak"} tabular style={{ fontSize: 11 }}>
                      {delta >= 0 ? "▲" : "▼"} {Math.abs(round(delta, 1))} vs previous
                    </T>
                  ) : null}
                </View>
              ) : null}
            </Row>
            <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 12, rowGap: 6 }}>
              {e.results.map((r) => (
                <Row key={r.subjectId} gap={6} style={{ width: "50%", paddingRight: 8 }}>
                  <SubjectDot slot={r.colorSlot} />
                  <T variant="caption" tone="muted" style={{ flex: 1 }} numberOfLines={1}>
                    {r.shortName}
                  </T>
                  <T variant="caption" weight="medium" tone={tone(r.pct)} tabular>
                    {round(r.marksObtained, 1)}/{round(r.maxMarks)}
                  </T>
                </Row>
              ))}
            </View>
          </Card>
        );
      })}
      {limit && exams.length > limit ? (
        <T variant="caption" tone="muted" style={{ textAlign: "center" }}>
          +{exams.length - limit} earlier exams
        </T>
      ) : null}
      <View style={{ height: 1, backgroundColor: c.canvas }} />
    </View>
  );
}
