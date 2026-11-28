import { View } from "react-native";
import { router, type Href } from "expo-router";
import { BellOff, CalendarCheck2, CheckCheck, ClipboardList, MessageCircleHeart, TriangleAlert } from "lucide-react-native";
import type { NotificationDTO } from "@contracts";
import { useTheme } from "@/theme";
import { useMarkAllRead, useNotifications } from "@/lib/queries";
import { timeAgo } from "@/lib/format";
import { Button, Card, EmptyState, ErrorState, Row, Screen, ScreenSkeleton, StackHeader } from "@/ui/core";
import { T } from "@/ui/Text";

const ICON = { nudge: MessageCircleHeart, test_assigned: ClipboardList, plan_ready: CalendarCheck2, plan_updated: CalendarCheck2, exam_added: ClipboardList, alert: TriangleAlert } as const;

/** Server hrefs are app paths ("/tests/<id>", "/plan"); map them to screens. */
function route(n: NotificationDTO): Href | null {
  if (!n.href) return null;
  const test = n.href.match(/\/tests\/(tst_[a-z0-9]+)/);
  if (test) return `/test/${test[1]}`;
  if (n.href.includes("/plan")) return "/plan";
  if (n.href.includes("/tests")) return "/tests";
  return null;
}

export default function Notifications() {
  const { c } = useTheme();
  const q = useNotifications();
  const read = useMarkAllRead();
  if (q.isLoading) return <ScreenSkeleton hero={false} />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const unread = q.data.filter((n) => !n.readAt).length;

  return (
    <Screen
      tabBar={false}
      header={<StackHeader title="Notifications" right={unread ? <Button title="Mark read" icon={CheckCheck} variant="ghost" size="sm" loading={read.isPending} onPress={() => read.mutate()} /> : undefined} />}
      onRefresh={() => q.refetch()}
      refreshing={q.isRefetching}
    >
      {q.data.length === 0 ? (
        <EmptyState icon={BellOff} title="You're all caught up" body="Messages from your mentor, new tests and plan updates appear here." />
      ) : (
        <View style={{ gap: 10 }}>
          {q.data.map((n) => {
            const I = ICON[n.kind];
            const target = route(n);
            return (
              <Card
                key={n.id}
                onPress={target ? () => router.push(target) : undefined}
                style={{ flexDirection: "row", gap: 12, backgroundColor: n.readAt ? c.card : c.primarySoft, borderColor: n.readAt ? c.border : `${c.primary}40` }}
              >
                <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: n.readAt ? c.muted : c.primary }}>
                  <I size={17} color={n.readAt ? c.mutedText : "#fff"} />
                </View>
                <View style={{ flex: 1 }}>
                  <Row style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                    <T variant="callout" weight="semibold" style={{ flex: 1 }}>
                      {n.title}
                    </T>
                    <T variant="caption" tone="muted" style={{ fontSize: 11 }}>
                      {timeAgo(n.createdAt)}
                    </T>
                  </Row>
                  {n.body ? (
                    <T variant="caption" tone="muted" style={{ marginTop: 3, lineHeight: 18 }}>
                      {n.body}
                    </T>
                  ) : null}
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
