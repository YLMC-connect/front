import { useRouter } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import { useUpcomingSchedules } from "../../hooks/useSchedules";
import { formatShortDate, toDateKey } from "../../lib/calendar";
import { isScheduleEnabled } from "../../services/scheduleService";
import type { ScheduleItem } from "../../types/schedule";
import {
  ScheduleDateBadge,
  SchedulePart,
  isOnDate,
  scheduleHref,
  scheduleMeta,
  scheduleTimeText,
} from "../schedule/ScheduleParts";
import { AppIcon } from "../ui/app-icon";
import { AppText } from "../ui/app-text";
import { Card } from "../ui/display";
import { MotionPressable } from "../ui/motion";
import { ListSkeleton } from "../ui/skeleton";

/** 오늘 일정 아래에 보일 다가오는 일정 수. */
export const UPCOMING_LIMIT = 4;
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
          variant="body"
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
                    variant="label"
                    weight="semibold"
                    tone="inverse"
                    style={styles.todayLabel}
                  >
                    오늘 · {scheduleTimeText(item)}
                  </AppText>
                  <AppText variant="title" tone="inverse" numberOfLines={2}>
                    {item.title}
                  </AppText>
                  {item.partName ? (
                    <AppText
                      variant="label"
                      tone="inverse"
                      style={styles.todayLabel}
                    >
                      {item.partName}
                    </AppText>
                  ) : null}
                </MotionPressable>
              ))}
              {groups.todayMore > 0 ? (
                <AppText
                  variant="label"
                  tone="inverse"
                  style={styles.todayLabel}
                >
                  오늘 일정 {groups.todayMore}개 더 있어요
                </AppText>
              ) : null}
            </View>
          ) : null}

          {groups.later.map((item, index) => {
            const meta = scheduleMeta(item);
            return (
              <MotionPressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`${formatShortDate(item.startDate)} ${item.title}${meta ? `, ${meta}` : ""}`}
                onPress={() => router.push(scheduleHref(item))}
                style={[styles.row, index > 0 && styles.rowDivider]}
                testID={`home-schedule-row-${item.id}`}
              >
                <ScheduleDateBadge dateKey={item.startDate} />
                <View style={styles.rowText}>
                  <AppText variant="body" weight="semibold" numberOfLines={2}>
                    {item.title}
                  </AppText>
                  {item.endDate !== item.startDate || !item.allDay ? (
                    <AppText variant="label" tone="muted" numberOfLines={2}>
                      {scheduleMeta({ ...item, partName: undefined })}
                    </AppText>
                  ) : null}
                  <SchedulePart item={item} />
                </View>
              </MotionPressable>
            );
          })}
        </>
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
  todayBox: {
    padding: theme.spacing[4],
    gap: theme.spacing[3],
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
  },
  todayRow: {
    gap: theme.spacing[1],
  },
  todayDivider: {
    paddingTop: theme.spacing[3],
    borderTopWidth: 1,
    borderTopColor: theme.colors.primaryStrong,
  },
  todayLabel: {
    opacity: 0.92,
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
});
