import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import {
  WEEKDAY_LABELS,
  daysBetween,
  formatMonthDay,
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

/**
 * 상세 '언제' 한 줄. 하루면 "12월 7일(월)", 여러 날이면 "12월 7일(월) ~ 19일(토)"
 * (달이 바뀌면 "12월 28일(월) ~ 1월 3일(일)").
 */
export function scheduleDateRangeText(item: ScheduleItem): string {
  const start = formatMonthDay(item.startDate);
  if (item.endDate === item.startDate) return start;
  const startDate = parseDateKey(item.startDate);
  const endDate = parseDateKey(item.endDate);
  const sameMonth =
    startDate &&
    endDate &&
    startDate.getFullYear() === endDate.getFullYear() &&
    startDate.getMonth() === endDate.getMonth();
  const end = sameMonth
    ? `${endDate.getDate()}일(${WEEKDAY_LABELS[endDate.getDay()]})`
    : formatMonthDay(item.endDate);
  return `${start} ~ ${end}`;
}

/** 여러 날 일정이면 "13일 동안"(양 끝 포함), 하루면 없음. */
export function scheduleDurationText(item: ScheduleItem): string | undefined {
  const days = daysBetween(item.startDate, item.endDate);
  return days && days > 0 ? `${days + 1}일 동안` : undefined;
}

/** 시작 전이면 "내일 시작" / "5일 뒤 시작". 오늘 시작했거나 지났으면 없음. */
export function scheduleStartsInText(
  item: ScheduleItem,
  todayKey: string,
): string | undefined {
  const days = daysBetween(todayKey, item.startDate);
  if (days === null || days <= 0) return undefined;
  return days === 1 ? "내일 시작" : `${days}일 뒤 시작`;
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

/** 요일 글자색: 일요일 빨강, 토요일 파랑, 그 외 기본. */
export function weekdayColor(dateKey: string): string {
  const weekday = parseDateKey(dateKey)?.getDay();
  if (weekday === 0) return theme.colors.dangerText;
  if (weekday === 6) return theme.colors.infoText;
  return theme.colors.text;
}

/** 일정 색 점(부서·일정 줄 공용). */
export function ScheduleDot({ item }: { item: Pick<ScheduleItem, "color"> }) {
  return (
    <View style={[styles.partDot, { backgroundColor: scheduleColor(item) }]} />
  );
}

/** 색 점 지름. 점 뒤 글자 들여쓰기 계산에 쓴다. */
export const SCHEDULE_DOT_SIZE = 8;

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
  const dayColor = isToday ? theme.colors.onPrimary : weekdayColor(dateKey);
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
      <ScheduleDot item={item} />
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
    width: SCHEDULE_DOT_SIZE,
    height: SCHEDULE_DOT_SIZE,
    borderRadius: SCHEDULE_DOT_SIZE / 2,
  },
});
