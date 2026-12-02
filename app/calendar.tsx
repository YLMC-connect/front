import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Screen } from "../src/components/layout/Screen";
import {
  SchedulePart,
  scheduleColor,
  scheduleHref,
  schedulePeriodText,
  scheduleTimeText,
  scheduleTint,
} from "../src/components/schedule/ScheduleParts";
import { AppIcon } from "../src/components/ui/app-icon";
import {
  AppText,
  Badge,
  Card,
  Empty,
  ErrorState,
  ListSkeleton,
  MotionPressable,
  SegmentedTabs,
  TopBar,
} from "../src/components/ui";
import { theme } from "../src/constants/theme";
import { useMonthSchedules } from "../src/hooks/useSchedules";
import {
  WEEKDAY_LABELS,
  buildMonthGrid,
  formatLongDate,
  parseDateKey,
  toDateKey,
  type MonthCell,
} from "../src/lib/calendar";
import { useEffectiveFontScale } from "../src/lib/fontScale";
import {
  groupSchedulesByDate,
  sortSchedules,
} from "../src/services/scheduleMapper";
import { isScheduleEnabled } from "../src/services/scheduleService";
import type { ScheduleItem } from "../src/types/schedule";

/** 칸 안 일정 막대 최대 개수. 넘치면 "+n". */
const MAX_CHIPS = 2;
/** 글자 배율이 이보다 크면 칸 안 글자 대신 점을 보이고, 처음 보기를 목록으로 한다. */
const LARGE_TEXT_SCALE = 1.1;

type ViewMode = "month" | "list";

function weekdayTone(weekday: number) {
  if (weekday === 0) return theme.colors.dangerText;
  if (weekday === 6) return theme.colors.infoText;
  return theme.colors.text;
}

export default function CalendarScreen() {
  const today = new Date();
  const todayKey = toDateKey(today);
  // 홈·상세에서 열면 그 날짜(?date=YYYY-MM-DD)로 연다. 배열로 오면(딥링크) 오늘.
  const params = useLocalSearchParams<{ date?: string }>();
  const initial =
    parseDateKey(typeof params.date === "string" ? params.date : undefined) ??
    today;
  const [month, setMonth] = useState({
    year: initial.getFullYear(),
    month: initial.getMonth(),
  });
  const [selectedKey, setSelectedKey] = useState(toDateKey(initial));
  const largeText = useEffectiveFontScale() > LARGE_TEXT_SCALE;
  const [mode, setMode] = useState<ViewMode>(largeText ? "list" : "month");

  const cells = useMemo(
    () => buildMonthGrid(month.year, month.month),
    [month.year, month.month],
  );
  const query = useMonthSchedules(month.year, month.month + 1);
  const monthRange = useMemo(() => {
    const inMonth = cells.filter((cell) => cell.inMonth);
    return { from: inMonth[0].key, to: inMonth[inMonth.length - 1].key };
  }, [cells]);
  // 서버는 그 달에 걸치는 일정만 준다. 앞뒤 달 칸은 흐리게 비워 둔다.
  const byDate = useMemo(
    () => groupSchedulesByDate(query.data ?? [], monthRange),
    [query.data, monthRange],
  );
  const selectedItems = byDate[selectedKey] ?? [];
  // 목록 보기: 여러 날 일정은 시작일(이전 달에 시작했으면 이달 1일)에 한 번만 두고 기간 글자로 알린다.
  const listByDate = useMemo(() => {
    const grouped: Record<string, ScheduleItem[]> = {};
    for (const item of sortSchedules(query.data ?? [])) {
      if (item.endDate < monthRange.from || item.startDate > monthRange.to) {
        continue;
      }
      const key =
        item.startDate < monthRange.from ? monthRange.from : item.startDate;
      (grouped[key] ??= []).push(item);
    }
    return grouped;
  }, [query.data, monthRange]);
  const listDates = Object.keys(listByDate).sort();

  const moveMonth = (delta: number) => {
    const next = new Date(month.year, month.month + delta, 1);
    setMonth({ year: next.getFullYear(), month: next.getMonth() });
    const isThisMonth =
      next.getFullYear() === today.getFullYear() &&
      next.getMonth() === today.getMonth();
    setSelectedKey(isThisMonth ? todayKey : toDateKey(next));
  };

  const goToday = () => {
    setMonth({ year: today.getFullYear(), month: today.getMonth() });
    setSelectedKey(todayKey);
  };

  const openDetail = (item: ScheduleItem, dateKey: string) =>
    router.push(scheduleHref(item, dateKey));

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
                size={26}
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
                size={26}
                color={theme.colors.textMuted}
              />
            </MotionPressable>
          </View>

          <SegmentedTabs
            items={[
              { key: "month", label: "달력" },
              { key: "list", label: "목록" },
            ]}
            active={mode}
            onChange={setMode}
            style={styles.modeTabs}
            testIDPrefix="calendar-mode"
          />

          {query.isPending ? (
            <View style={styles.loading}>
              <ListSkeleton rows={3} />
            </View>
          ) : mode === "list" ? (
            <View style={styles.list} testID="calendar-list">
              {listDates.length === 0 ? (
                <AppText
                  variant="body"
                  tone="muted"
                  style={styles.dayEmpty}
                  testID="calendar-list-empty"
                >
                  이번 달 일정이 없어요.
                </AppText>
              ) : (
                listDates.map((dateKey) => (
                  <View key={dateKey} style={styles.listGroup}>
                    <View style={styles.listDateRow}>
                      <AppText
                        variant="heading"
                        style={{
                          color: weekdayTone(
                            parseDateKey(dateKey)?.getDay() ?? 1,
                          ),
                        }}
                      >
                        {formatLongDate(dateKey)}
                      </AppText>
                      {dateKey === todayKey ? <Badge solid>오늘</Badge> : null}
                    </View>
                    {listByDate[dateKey].map((item) => (
                      <ScheduleRow
                        key={`${dateKey}-${item.id}`}
                        item={item}
                        onPress={() => openDetail(item, dateKey)}
                        testID={`calendar-list-row-${dateKey}-${item.id}`}
                      />
                    ))}
                  </View>
                ))
              )}
            </View>
          ) : (
            <>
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
                        dotMode={largeText}
                        onPress={() => setSelectedKey(cell.key)}
                      />
                    ))}
                  </View>
                ))}
              </View>

              <View style={styles.dayList} testID="calendar-day-list">
                <AppText variant="heading">
                  {formatLongDate(selectedKey)}
                </AppText>
                {selectedItems.length === 0 ? (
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
                    <ScheduleRow
                      key={item.id}
                      item={item}
                      onPress={() => openDetail(item, selectedKey)}
                      testID={`calendar-day-row-${item.id}`}
                    />
                  ))
                )}
              </View>
            </>
          )}
        </ScrollView>
      )}
    </Screen>
  );
}

/** 날짜별 일정 한 줄: 왼쪽 색 막대 · 시각 · 제목 · 기간 · 부서. 누르면 상세. */
function ScheduleRow({
  item,
  onPress,
  testID,
}: {
  item: ScheduleItem;
  onPress: () => void;
  testID: string;
}) {
  const period = schedulePeriodText(item);
  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${scheduleTimeText(item)} ${item.title}`}
      style={styles.row}
      testID={testID}
    >
      <View style={[styles.rowBar, { backgroundColor: scheduleColor(item) }]} />
      <View style={styles.rowText}>
        <AppText variant="label" weight="semibold" tone="brand">
          {scheduleTimeText(item)}
        </AppText>
        <AppText variant="body" weight="semibold">
          {item.title}
        </AppText>
        {period ? (
          <AppText variant="label" tone="muted">
            {period}
          </AppText>
        ) : null}
        <SchedulePart item={item} />
      </View>
      <AppIcon
        name="chevron-right"
        size={20}
        color={theme.colors.borderStrong}
      />
    </Card>
  );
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
          {shown.map((item) => (
            <View
              key={item.id}
              style={[styles.dot, { backgroundColor: scheduleColor(item) }]}
            />
          ))}
        </View>
      ) : (
        shown.map((item) => (
          <View
            key={item.id}
            style={[
              styles.chip,
              {
                backgroundColor: scheduleTint(item),
                borderLeftColor: scheduleColor(item),
              },
            ]}
          >
            <AppText
              numberOfLines={1}
              variant="caption"
              style={styles.chipText}
            >
              {item.title}
            </AppText>
          </View>
        ))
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
  loading: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[4],
  },
  scroll: {
    paddingBottom: theme.spacing[12],
  },
  monthHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing[3],
    paddingVertical: theme.spacing[2],
  },
  monthArrow: {
    width: theme.layout.touchTarget,
    height: theme.layout.touchTarget,
    alignItems: "center",
    justifyContent: "center",
  },
  modeTabs: {
    marginHorizontal: theme.layout.screenX,
    marginBottom: theme.spacing[3],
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
    color: theme.colors.text,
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
  list: {
    paddingHorizontal: theme.layout.screenX,
    gap: theme.spacing[6],
  },
  listGroup: {
    gap: theme.spacing[3],
  },
  listDateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
  },
  rowBar: {
    alignSelf: "stretch",
    width: 4,
    borderRadius: 2,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
});
