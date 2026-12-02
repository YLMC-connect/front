import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import {
  WEEKDAY_LABELS,
  formatShortDate,
  parseDateKey,
} from "../../lib/calendar";
import type { ScheduleItem } from "../../types/schedule";
import { AppText } from "../ui/app-text";

/** 일정 색(관리자가 고른 색, 없으면 기본 파랑). */
export function scheduleColor(item: Pick<ScheduleItem, "color">): string {
  return item.color ?? theme.colors.infoIcon;
}

/** `#RRGGBB` 를 옅은 바탕색(투명도 12%)으로. */
export function scheduleTint(item: Pick<ScheduleItem, "color">): string {
  return item.color ? `${item.color}1F` : theme.colors.infoSubtle;
}

/** "종일" 또는 "오후 7:30 ~ 오후 9:00". */
export function scheduleTimeText(item: ScheduleItem): string {
  if (item.allDay || !item.timeLabel) return "종일";
  return item.endTimeLabel
    ? `${item.timeLabel} ~ ${item.endTimeLabel}`
    : item.timeLabel;
}

/** 여러 날 일정이면 "12.07 (월) ~ 12.19 (토)", 하루면 없음. */
export function schedulePeriodText(item: ScheduleItem): string | undefined {
  return item.endDate !== item.startDate
    ? `${formatShortDate(item.startDate)} ~ ${formatShortDate(item.endDate)}`
    : undefined;
}

/** 목록 보조 글자: 기간 · 시각(종일이면 생략) · 부서. */
export function scheduleMeta(item: ScheduleItem): string {
  return [
    schedulePeriodText(item),
    item.allDay ? undefined : scheduleTimeText(item),
    item.partName,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** 그날(dateKey)에 걸치는 일정인지. */
export function isOnDate(item: ScheduleItem, dateKey: string) {
  return item.startDate <= dateKey && item.endDate >= dateKey;
}

/** 일정 상세 경로. 상세는 그 달 목록에서 id 로 찾는다. */
export function scheduleHref(item: ScheduleItem, dateKey = item.startDate) {
  return {
    pathname: "/schedule/[id]" as const,
    params: { id: item.id, date: dateKey },
  };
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

/** 부서 이름 앞 색 점. */
export function SchedulePart({ item }: { item: ScheduleItem }) {
  if (!item.partName) return null;
  return (
    <View style={styles.part}>
      <View
        style={[styles.partDot, { backgroundColor: scheduleColor(item) }]}
      />
      <AppText variant="label" tone="muted" numberOfLines={1}>
        {item.partName}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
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
  part: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[1],
  },
  partDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
