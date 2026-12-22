import { useRouter } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import { useUpcomingSchedules } from "../../hooks/useSchedules";
import { formatShortDate, toDateKey } from "../../lib/calendar";
import { isScheduleEnabled } from "../../services/scheduleService";
import type { ScheduleItem } from "../../types/schedule";
import {
  ScheduleDot,
  isOnDate,
  scheduleHref,
  schedulePeriodText,
  scheduleTimeText,
  weekdayColor,
} from "../schedule/ScheduleParts";
import { AppIcon } from "../ui/app-icon";
import { AppText } from "../ui/app-text";
import { Card } from "../ui/display";
import { MotionPressable } from "../ui/motion";
import { ListSkeleton } from "../ui/skeleton";
import { isQueryFailed } from "../../lib/queryState";

/** 카드 전체(오늘 + 다가오는 일정)에 보일 최대 줄 수. 아래 카드들이 첫 화면에서 밀려나지 않게 한다. */
export const SCHEDULE_ROW_LIMIT = 2;
/** 오늘 일정 강조에 보일 최대 수. 남은 줄에 다가오는 일정을 채운다. */
const TODAY_LIMIT = 2;
/** 서버에서 받을 개수: 서버 최대(20). 오늘 일정 "N개 더" 를 서버 최대(20개)까지 센다. */
const FETCH_SIZE = 20;

export function splitTodaySchedules(items: ScheduleItem[], todayKey: string) {
  const today = items.filter((item) => isOnDate(item, todayKey));
  const later = items.filter((item) => !isOnDate(item, todayKey));
  const shownToday = today.slice(0, TODAY_LIMIT);
  return {
    today: shownToday,
    todayMore: Math.max(today.length - TODAY_LIMIT, 0),
    later: later.slice(0, SCHEDULE_ROW_LIMIT - shownToday.length),
  };
}

/** 날짜 줄 앞부분: "12.07 (월) ~ 12.19 (토)" + 종일이 아니면 시각. 잘리지 않는다. */
export function scheduleDateText(item: ScheduleItem): string {
  const period = schedulePeriodText(item) ?? formatShortDate(item.startDate);
  return item.allDay ? period : `${period} ${scheduleTimeText(item)}`;
}

/**
 * 첫 줄: 날짜(기간·시각) · 부서. 날짜는 다 보이고, 부서는 남는 자리만큼만 보이다 넘치면 "…".
 * 일요일 시작은 빨강, 토요일은 파랑.
 */
function DateLine({ item }: { item: ScheduleItem }) {
  return (
    <View style={styles.dateLine}>
      <AppText
        variant="label"
        weight="semibold"
        style={[styles.dateText, { color: weekdayColor(item.startDate) }]}
      >
        {scheduleDateText(item)}
      </AppText>
      {item.partName ? (
        <AppText
          variant="label"
          tone="muted"
          numberOfLines={1}
          ellipsizeMode="tail"
          style={styles.partText}
          testID={`home-schedule-part-${item.id}`}
        >
          {` · ${item.partName}`}
        </AppText>
      ) : null}
    </View>
  );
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
  if (!isScheduleEnabled() || isQueryFailed(query)) return null;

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
        // 카드 안에 회색 상자를 또 두면 눌리는 칸처럼 보여 글자만 둔다.
        <AppText
          variant="body"
          tone="muted"
          style={styles.emptyText}
          testID="home-schedule-empty"
        >
          다가오는 일정이 없어요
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
              {groups.later.map((item, index) => (
                <MotionPressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${scheduleDateText(item)} ${item.title}${item.partName ? `, ${item.partName}` : ""}`}
                  onPress={() => router.push(scheduleHref(item))}
                  style={[styles.row, index > 0 && styles.rowDivider]}
                  testID={`home-schedule-row-${item.id}`}
                >
                  <DateLine item={item} />
                  <View style={styles.titleLine}>
                    <ScheduleDot item={item} />
                    <AppText
                      variant="body"
                      weight="semibold"
                      numberOfLines={1}
                      style={styles.title}
                    >
                      {item.title}
                    </AppText>
                  </View>
                </MotionPressable>
              ))}
            </View>
          ) : null}
        </>
      )}
    </Card>
  );
}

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
  emptyText: {
    paddingBottom: theme.spacing[2],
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
    gap: 2,
    paddingVertical: theme.spacing[2],
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  dateLine: {
    flexDirection: "row",
    alignItems: "center",
  },
  dateText: {
    // 날짜는 줄이지 않는다. 큰 글씨에서 한 줄을 넘으면 카드 안에서 다음 줄로 내려간다.
    flexShrink: 0,
    maxWidth: "100%",
  },
  partText: {
    // 남는 폭만 쓰고 넘치면 "…".
    flexShrink: 1,
  },
  titleLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
  },
  title: {
    flex: 1,
  },
});
