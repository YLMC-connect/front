import { useRouter } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import { useUpcomingSchedules } from "../../hooks/useSchedules";
import { formatShortDate, parseDateKey, toDateKey } from "../../lib/calendar";
import { isScheduleEnabled } from "../../services/scheduleService";
import type { ScheduleItem } from "../../types/schedule";
import {
  isOnDate,
  scheduleColor,
  scheduleHref,
  scheduleTimeText,
} from "../schedule/ScheduleParts";
import { AppIcon } from "../ui/app-icon";
import { AppText } from "../ui/app-text";
import { Card } from "../ui/display";
import { MotionPressable } from "../ui/motion";
import { ListSkeleton } from "../ui/skeleton";

/** 오늘 일정 아래에 보일 다가오는 일정 수. */
export const UPCOMING_LIMIT = 3;
/** 오늘 일정 강조에 보일 최대 수. */
const TODAY_LIMIT = 2;
/** 서버에서 받을 개수(오늘 일정 + 다가오는 일정). */
const FETCH_SIZE = UPCOMING_LIMIT + TODAY_LIMIT + 2;

export function splitTodaySchedules(items: ScheduleItem[], todayKey: string) {
  const today = items.filter((item) => isOnDate(item, todayKey));
  const later = items.filter((item) => !isOnDate(item, todayKey));
  return {
    today: today.slice(0, TODAY_LIMIT),
    todayMore: Math.max(today.length - TODAY_LIMIT, 0),
    later: later.slice(0, UPCOMING_LIMIT),
  };
}

/** "12.06" + 요일. 일요일은 빨강, 토요일은 파랑. */
function ShortDate({ dateKey }: { dateKey: string }) {
  const weekday = parseDateKey(dateKey)?.getDay() ?? 1;
  const color =
    weekday === 0
      ? theme.colors.dangerText
      : weekday === 6
        ? theme.colors.infoText
        : theme.colors.text;
  return (
    <AppText variant="label" weight="semibold" style={[styles.date, { color }]}>
      {formatShortDate(dateKey)}
    </AppText>
  );
}

/** 둘째 줄: 부서 · 끝 날짜(여러 날) · 시각(종일 아니면). */
export function compactMeta(item: ScheduleItem): string {
  return [
    item.partName,
    item.endDate !== item.startDate
      ? `~ ${formatShortDate(item.endDate)}`
      : undefined,
    item.allDay ? undefined : scheduleTimeText(item),
  ]
    .filter(Boolean)
    .join(" · ");
}

export function UpcomingScheduleCard({ today = new Date() }: { today?: Date }) {
  const router = useRouter();
  const todayKey = toDateKey(today);
  const query = useUpcomingSchedules(FETCH_SIZE);
  const groups = useMemo(
    () => splitTodaySchedules(query.data ?? [], todayKey),
    [query.data, todayKey],
  );

  // 꺼짐이거나 불러오지 못하면 홈의 다른 카드처럼 숨긴다.
  if (!isScheduleEnabled() || query.isError) return null;

  const empty = groups.today.length === 0 && groups.later.length === 0;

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
      ) : empty ? (
        <AppText
          variant="label"
          tone="muted"
          style={styles.empty}
          testID="home-schedule-empty"
        >
          다가오는 일정이 없어요.
        </AppText>
      ) : (
        <>
          {groups.today.length > 0 ? (
            <View style={styles.todayBox} testID="home-schedule-today">
              {groups.today.map((item, index) => (
                <MotionPressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`오늘 ${scheduleTimeText(item)} ${item.title}`}
                  onPress={() => router.push(scheduleHref(item, todayKey))}
                  style={[styles.todayRow, index > 0 && styles.todayDivider]}
                  testID={`home-schedule-today-${item.id}`}
                >
                  <AppText
                    variant="caption"
                    tone="inverse"
                    style={styles.todayLabel}
                  >
                    오늘 · {scheduleTimeText(item)}
                    {item.partName ? ` · ${item.partName}` : ""}
                  </AppText>
                  <AppText variant="heading" tone="inverse" numberOfLines={1}>
                    {item.title}
                  </AppText>
                </MotionPressable>
              ))}
              {groups.todayMore > 0 ? (
                <AppText
                  variant="caption"
                  tone="inverse"
                  style={styles.todayLabel}
                >
                  오늘 일정 {groups.todayMore}개 더 있어요
                </AppText>
              ) : null}
            </View>
          ) : null}

          {groups.later.length > 0 ? (
            <View>
              {groups.later.map((item, index) => {
                const meta = compactMeta(item);
                return (
                  <MotionPressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${formatShortDate(item.startDate)} ${item.title}${meta ? `, ${meta}` : ""}`}
                    onPress={() => router.push(scheduleHref(item))}
                    style={[styles.row, index > 0 && styles.rowDivider]}
                    testID={`home-schedule-row-${item.id}`}
                  >
                    <ShortDate dateKey={item.startDate} />
                    <View style={styles.rowText}>
                      <View style={styles.titleLine}>
                        <View
                          style={[
                            styles.dot,
                            { backgroundColor: scheduleColor(item) },
                          ]}
                        />
                        <AppText
                          variant="body"
                          weight="semibold"
                          numberOfLines={1}
                          style={styles.title}
                        >
                          {item.title}
                        </AppText>
                      </View>
                      {meta ? (
                        <AppText
                          variant="caption"
                          tone="muted"
                          numberOfLines={1}
                          style={styles.meta}
                        >
                          {meta}
                        </AppText>
                      ) : null}
                    </View>
                  </MotionPressable>
                );
              })}
            </View>
          ) : null}
        </>
      )}
    </Card>
  );
}

const DOT = 8;

const styles = StyleSheet.create({
  card: {
    marginHorizontal: theme.layout.screenX,
    paddingVertical: theme.spacing[3],
    gap: theme.spacing[1],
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
    paddingVertical: theme.spacing[2],
  },
  todayBox: {
    paddingHorizontal: theme.spacing[3],
    paddingVertical: theme.spacing[2],
    gap: theme.spacing[2],
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.primary,
  },
  todayRow: {
    gap: 2,
  },
  todayDivider: {
    paddingTop: theme.spacing[2],
    borderTopWidth: 1,
    borderTopColor: theme.colors.primaryStrong,
  },
  todayLabel: {
    opacity: 0.92,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing[3],
    paddingVertical: theme.spacing[2],
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  date: {
    // 제목 첫 줄과 높이를 맞춘다(본문 줄 높이 − 라벨 줄 높이의 절반).
    paddingTop:
      (theme.typography.body.lineHeight - theme.typography.label.lineHeight) /
      2,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  titleLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
  },
  title: {
    flex: 1,
  },
  meta: {
    // 색 점 뒤 제목 시작 위치에 맞춘다.
    marginLeft: DOT + theme.spacing[2],
  },
});
