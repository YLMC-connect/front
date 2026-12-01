import { useRouter } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import { useSchedules } from "../../hooks/useSchedules";
import {
  WEEKDAY_LABELS,
  addDays,
  formatShortDate,
  parseDateKey,
  toDateKey,
} from "../../lib/calendar";
import { upcomingSchedules } from "../../services/scheduleMapper";
import { isScheduleEnabled } from "../../services/scheduleService";
import type { ScheduleItem } from "../../types/schedule";
import { AppIcon } from "../ui/app-icon";
import { AppText } from "../ui/app-text";
import { Card } from "../ui/display";
import { MotionPressable } from "../ui/motion";
import { ListSkeleton } from "../ui/skeleton";

/** 홈 카드에 보일 일정 수. 나머지는 캘린더에서 본다. */
export const UPCOMING_LIMIT = 4;
/** 다가오는 일정을 찾는 범위(오늘부터 며칠). */
const LOOKAHEAD_DAYS = 60;

/** 일정 줄 보조 글자: 여러 날이면 기간, 그다음 시간·장소. */
export function scheduleMeta(item: ScheduleItem): string {
  const period =
    item.endDate !== item.startDate
      ? `${formatShortDate(item.startDate)} ~ ${formatShortDate(item.endDate)}`
      : undefined;
  return [period, item.timeLabel, item.place].filter(Boolean).join(" · ");
}

/** 왼쪽 날짜 칸: 월 · 일 · 요일. 일요일은 빨강, 토요일은 파랑, 오늘은 진한 바탕. */
export function ScheduleDateBadge({
  dateKey,
  isToday = false,
}: {
  dateKey: string;
  isToday?: boolean;
}) {
  const date = parseDateKey(dateKey);
  if (!date) return null;
  const weekday = date.getDay();
  const dayColor = isToday
    ? theme.colors.onPrimary
    : weekday === 0
      ? theme.colors.dangerText
      : weekday === 6
        ? theme.colors.infoText
        : theme.colors.text;
  const subColor = isToday ? theme.colors.onPrimary : theme.colors.textMuted;

  return (
    <View style={[styles.dateBadge, isToday && styles.dateBadgeToday]}>
      <AppText variant="caption" style={{ color: subColor }}>
        {date.getMonth() + 1}월
      </AppText>
      <AppText variant="heading" style={{ color: dayColor }}>
        {date.getDate()}
      </AppText>
      <AppText variant="caption" style={{ color: subColor }}>
        {isToday ? "오늘" : WEEKDAY_LABELS[weekday]}
      </AppText>
    </View>
  );
}

export function UpcomingScheduleCard({ today = new Date() }: { today?: Date }) {
  const router = useRouter();
  const todayKey = toDateKey(today);
  const query = useSchedules({
    from: todayKey,
    to: toDateKey(addDays(today, LOOKAHEAD_DAYS)),
  });
  const items = useMemo(
    () => upcomingSchedules(query.data ?? [], todayKey, UPCOMING_LIMIT),
    [query.data, todayKey],
  );

  // 서버 연결 전(꺼짐)이거나 불러오지 못하면 홈의 다른 카드처럼 숨긴다.
  if (!isScheduleEnabled() || query.isError) return null;

  return (
    <Card style={styles.card} testID="home-upcoming-schedule">
      <View style={styles.header}>
        <AppText variant="heading" style={styles.headerTitle}>
          다가오는 일정
        </AppText>
        <MotionPressable
          accessibilityRole="button"
          accessibilityLabel="캘린더 열기"
          hitSlop={8}
          onPress={() => router.push("/calendar")}
          style={styles.headerLink}
          testID="home-schedule-open-calendar"
        >
          <AppText variant="label" weight="semibold" tone="brand">
            캘린더
          </AppText>
          <AppIcon
            name="chevron-right"
            size={16}
            color={theme.colors.primaryStrong}
          />
        </MotionPressable>
      </View>

      {query.isPending ? (
        <ListSkeleton rows={2} />
      ) : items.length === 0 ? (
        <AppText
          variant="body"
          tone="muted"
          style={styles.empty}
          testID="home-schedule-empty"
        >
          다가오는 일정이 없어요.
        </AppText>
      ) : (
        <View>
          {items.map((item, index) => {
            const meta = scheduleMeta(item);
            // 오늘 진행 중인 여러 날 일정은 오늘로 보인다.
            const shownDate =
              item.startDate < todayKey ? todayKey : item.startDate;
            return (
              <MotionPressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`${formatShortDate(shownDate)} ${item.title}${meta ? `, ${meta}` : ""}`}
                onPress={() =>
                  router.push({
                    pathname: "/calendar",
                    params: { date: shownDate },
                  })
                }
                style={[styles.row, index > 0 && styles.rowDivider]}
                testID={`home-schedule-row-${item.id}`}
              >
                <ScheduleDateBadge
                  dateKey={shownDate}
                  isToday={shownDate === todayKey}
                />
                <View style={styles.rowText}>
                  <AppText variant="body" weight="semibold" numberOfLines={2}>
                    {item.title}
                  </AppText>
                  {meta ? (
                    <AppText variant="label" tone="muted" numberOfLines={2}>
                      {meta}
                    </AppText>
                  ) : null}
                </View>
              </MotionPressable>
            );
          })}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: theme.layout.screenX,
    gap: theme.spacing[2],
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
  },
  headerTitle: {
    flex: 1,
  },
  headerLink: {
    minHeight: theme.layout.touchTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  empty: {
    paddingVertical: theme.spacing[4],
    textAlign: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[4],
    paddingVertical: theme.spacing[3],
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  dateBadge: {
    minWidth: 52,
    paddingVertical: theme.spacing[1],
    paddingHorizontal: theme.spacing[2],
    borderRadius: theme.radius.sm,
    alignItems: "center",
    backgroundColor: theme.colors.bg,
  },
  dateBadgeToday: {
    backgroundColor: theme.colors.primary,
  },
});
