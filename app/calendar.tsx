import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { scheduleMeta } from "../src/components/home/UpcomingScheduleCard";
import { Screen } from "../src/components/layout/Screen";
import { AppIcon } from "../src/components/ui/app-icon";
import {
  AppText,
  Card,
  Empty,
  ErrorState,
  MotionPressable,
  TopBar,
} from "../src/components/ui";
import { theme } from "../src/constants/theme";
import { useSchedules } from "../src/hooks/useSchedules";
import {
  WEEKDAY_LABELS,
  buildMonthGrid,
  formatLongDate,
  parseDateKey,
  toDateKey,
  type MonthCell,
} from "../src/lib/calendar";
import { useEffectiveFontScale } from "../src/lib/fontScale";
import { groupSchedulesByDate } from "../src/services/scheduleMapper";
import { isScheduleEnabled } from "../src/services/scheduleService";
import type { ScheduleItem } from "../src/types/schedule";

/** 칸 안 일정 막대 색(한 가지). */
const CHIP = {
  bg: theme.colors.infoSubtle,
  bar: theme.colors.infoIcon,
  fg: theme.colors.infoText,
};

/** 칸 안 일정 막대 최대 개수. 넘치면 "+n". */
const MAX_CHIPS = 2;
/** 글자 배율이 이보다 크면 칸 안 글자 대신 점으로 보인다(칸 폭이 좁아 글자가 잘리므로). */
const DOT_MODE_SCALE = 1.1;

function weekdayTone(weekday: number) {
  if (weekday === 0) return theme.colors.dangerText;
  if (weekday === 6) return theme.colors.infoText;
  return theme.colors.text;
}

export default function CalendarScreen() {
  const today = new Date();
  const todayKey = toDateKey(today);
  // 홈 일정 줄에서 열면 그 날짜(?date=YYYY-MM-DD)로 연다.
  const params = useLocalSearchParams<{ date?: string }>();
  // 같은 키가 여러 번 오면(딥링크 등) 배열이 되므로 문자열일 때만 쓴다.
  const initial =
    parseDateKey(typeof params.date === "string" ? params.date : undefined) ??
    today;
  const [month, setMonth] = useState({
    year: initial.getFullYear(),
    month: initial.getMonth(),
  });
  const [selectedKey, setSelectedKey] = useState(toDateKey(initial));
  const dotMode = useEffectiveFontScale() > DOT_MODE_SCALE;

  const cells = useMemo(
    () => buildMonthGrid(month.year, month.month),
    [month.year, month.month],
  );
  const range = { from: cells[0].key, to: cells[cells.length - 1].key };
  const query = useSchedules(range);
  const byDate = useMemo(
    () => groupSchedulesByDate(query.data ?? [], range),
    // 범위는 칸 목록에서만 나온다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query.data, range.from, range.to],
  );
  const selectedItems = byDate[selectedKey] ?? [];

  const moveMonth = (delta: number) => {
    const next = new Date(month.year, month.month + delta, 1);
    setMonth({ year: next.getFullYear(), month: next.getMonth() });
    // 옮긴 달의 1일을 고른다(오늘이 있는 달이면 오늘).
    const isThisMonth =
      next.getFullYear() === today.getFullYear() &&
      next.getMonth() === today.getMonth();
    setSelectedKey(isThisMonth ? todayKey : toDateKey(next));
  };

  const goToday = () => {
    setMonth({ year: today.getFullYear(), month: today.getMonth() });
    setSelectedKey(todayKey);
  };

  const rows = Array.from({ length: 6 }, (_, row) =>
    cells.slice(row * 7, row * 7 + 7),
  );

  return (
    <Screen scroll={false} padded={false} testID="screen-calendar">
      <TopBar
        title="교회 일정"
        back
        onBack={() => {
          if (router.canGoBack()) {
            router.back();
            return;
          }
          router.replace("/");
        }}
        right={
          isScheduleEnabled() ? (
            <MotionPressable
              accessibilityRole="button"
              accessibilityLabel="오늘로 이동"
              hitSlop={8}
              onPress={goToday}
              style={styles.todayButton}
              testID="calendar-today"
            >
              <AppText variant="label" weight="semibold" tone="brand">
                오늘
              </AppText>
            </MotionPressable>
          ) : undefined
        }
      />

      {!isScheduleEnabled() ? (
        <Empty
          icon="calendar"
          title="교회 일정을 준비하고 있어요"
          description="일정이 등록되면 여기에서 볼 수 있어요."
          style={styles.state}
          testID="calendar-not-ready"
        />
      ) : query.isError ? (
        <View style={styles.state}>
          <ErrorState
            message="일정을 불러오지 못했어요."
            onRetry={() => query.refetch()}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl
              refreshing={query.isRefetching}
              onRefresh={() => void query.refetch()}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
            />
          }
        >
          <View style={styles.monthHeader}>
            <MotionPressable
              accessibilityRole="button"
              accessibilityLabel="이전 달"
              hitSlop={8}
              onPress={() => moveMonth(-1)}
              style={styles.monthArrow}
              testID="calendar-prev-month"
            >
              <AppIcon
                name="chevron-left"
                size={24}
                color={theme.colors.textMuted}
              />
            </MotionPressable>
            <AppText variant="title" testID="calendar-month-label">
              {month.year}년 {month.month + 1}월
            </AppText>
            <MotionPressable
              accessibilityRole="button"
              accessibilityLabel="다음 달"
              hitSlop={8}
              onPress={() => moveMonth(1)}
              style={styles.monthArrow}
              testID="calendar-next-month"
            >
              <AppIcon
                name="chevron-right"
                size={24}
                color={theme.colors.textMuted}
              />
            </MotionPressable>
          </View>

          <View style={styles.weekdayRow}>
            {WEEKDAY_LABELS.map((label, weekday) => (
              <View key={label} style={styles.weekdayCell}>
                <AppText
                  variant="label"
                  weight="semibold"
                  style={{ color: weekdayTone(weekday) }}
                >
                  {label}
                </AppText>
              </View>
            ))}
          </View>

          <View style={styles.grid}>
            {rows.map((week) => (
              <View key={week[0].key} style={styles.gridRow}>
                {week.map((cell) => (
                  <DayCell
                    key={cell.key}
                    cell={cell}
                    items={byDate[cell.key] ?? []}
                    isToday={cell.key === todayKey}
                    isSelected={cell.key === selectedKey}
                    dotMode={dotMode}
                    onPress={() => setSelectedKey(cell.key)}
                  />
                ))}
              </View>
            ))}
          </View>

          <View style={styles.dayList} testID="calendar-day-list">
            <AppText variant="heading">{formatLongDate(selectedKey)}</AppText>
            {query.isPending ? null : selectedItems.length === 0 ? (
              <AppText
                variant="body"
                tone="muted"
                style={styles.dayEmpty}
                testID="calendar-day-empty"
              >
                이날은 일정이 없어요.
              </AppText>
            ) : (
              selectedItems.map((item) => (
                <Card
                  key={item.id}
                  style={styles.dayRow}
                  testID={`calendar-day-row-${item.id}`}
                >
                  <View style={styles.dayRowTime}>
                    <AppText variant="label" weight="semibold" tone="brand">
                      {item.timeLabel ?? "종일"}
                    </AppText>
                  </View>
                  <View style={styles.dayRowText}>
                    <AppText variant="body" weight="semibold">
                      {item.title}
                    </AppText>
                    {dayRowMeta(item) ? (
                      <AppText variant="label" tone="muted">
                        {dayRowMeta(item)}
                      </AppText>
                    ) : null}
                    {item.description ? (
                      <AppText variant="label">{item.description}</AppText>
                    ) : null}
                  </View>
                </Card>
              ))
            )}
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}

/** 날짜별 목록 보조 글자: 시각은 왼쪽에 따로 보이므로 기간·장소만. */
function dayRowMeta(item: ScheduleItem) {
  return scheduleMeta({ ...item, timeLabel: undefined });
}

function DayCell({
  cell,
  items,
  isToday,
  isSelected,
  dotMode,
  onPress,
}: {
  cell: MonthCell;
  items: ScheduleItem[];
  isToday: boolean;
  isSelected: boolean;
  dotMode: boolean;
  onPress: () => void;
}) {
  const label = `${formatLongDate(cell.key)}${items.length ? `, 일정 ${items.length}개` : ""}`;
  const shown = items.slice(0, dotMode ? 3 : MAX_CHIPS);
  const rest = items.length - shown.length;

  return (
    <MotionPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={isSelected ? { selected: true } : {}}
      onPress={onPress}
      style={[
        styles.cell,
        dotMode ? styles.cellDot : styles.cellChip,
        isSelected && styles.cellSelected,
        !cell.inMonth && styles.cellOutside,
      ]}
      testID={`calendar-day-${cell.key}`}
    >
      <View style={[styles.dayNumber, isToday && styles.dayNumberToday]}>
        <AppText
          variant="label"
          weight="semibold"
          style={{
            color: isToday
              ? theme.colors.onPrimary
              : cell.inMonth
                ? weekdayTone(cell.weekday)
                : theme.colors.textDisabled,
          }}
        >
          {cell.day}
        </AppText>
      </View>

      {dotMode ? (
        <View style={styles.dots}>
          {shown.map((item, index) => (
            <View
              key={`${item.id}-${index}`}
              style={[styles.dot, { backgroundColor: CHIP.bar }]}
            />
          ))}
        </View>
      ) : (
        shown.map((item, index) => {
          const colors = CHIP;
          return (
            <View
              key={`${item.id}-${index}`}
              style={[
                styles.chip,
                { backgroundColor: colors.bg, borderLeftColor: colors.bar },
              ]}
            >
              <AppText
                numberOfLines={1}
                variant="caption"
                style={[styles.chipText, { color: colors.fg }]}
              >
                {item.title}
              </AppText>
            </View>
          );
        })
      )}
      {rest > 0 ? (
        <AppText variant="caption" tone="muted" style={styles.more}>
          +{rest}
        </AppText>
      ) : null}
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  todayButton: {
    minHeight: theme.layout.touchTarget,
    paddingHorizontal: theme.spacing[2],
    justifyContent: "center",
  },
  state: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[10],
  },
  scroll: {
    paddingBottom: theme.spacing[12],
  },
  monthHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing[3],
    paddingVertical: theme.spacing[3],
  },
  monthArrow: {
    width: theme.layout.touchTarget,
    height: theme.layout.touchTarget,
    alignItems: "center",
    justifyContent: "center",
  },
  weekdayRow: {
    flexDirection: "row",
    paddingBottom: theme.spacing[2],
  },
  weekdayCell: {
    flex: 1,
    alignItems: "center",
  },
  grid: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  gridRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  cell: {
    flex: 1,
    minWidth: 0,
    paddingTop: theme.spacing[1],
    paddingHorizontal: 2,
    paddingBottom: theme.spacing[1],
    alignItems: "center",
    gap: 3,
  },
  cellChip: {
    minHeight: 84,
  },
  cellDot: {
    minHeight: 64,
  },
  cellSelected: {
    backgroundColor: theme.colors.primarySubtle,
  },
  cellOutside: {
    opacity: 0.5,
  },
  dayNumber: {
    minWidth: 28,
    height: 28,
    paddingHorizontal: 4,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  dayNumberToday: {
    backgroundColor: theme.colors.primary,
  },
  chip: {
    alignSelf: "stretch",
    paddingVertical: 2,
    paddingHorizontal: 3,
    borderLeftWidth: 3,
    borderRadius: 4,
  },
  chipText: {
    // 칸 폭이 좁아(약 55pt) 칸 안 글자만 한 단계 작게 둔다. 큰 글씨 설정이면 점으로 바뀐다.
    fontSize: 11,
    lineHeight: 15,
  },
  dots: {
    flexDirection: "row",
    gap: 4,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  more: {
    fontSize: 11,
    lineHeight: 14,
  },
  dayList: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[5],
    gap: theme.spacing[3],
  },
  dayEmpty: {
    paddingVertical: theme.spacing[3],
  },
  dayRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing[3],
  },
  dayRowTime: {
    // "오후 11:30" 이 들어가는 폭. 줄마다 제목 시작 위치를 맞춘다.
    minWidth: 72,
  },
  dayRowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
});
