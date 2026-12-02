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
  assignScheduleLanes,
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
  const lanes = useMemo(
    () => assignScheduleLanes(query.data ?? [], monthRange),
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
                size={22}
                color={theme.colors.text}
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
                size={22}
                color={theme.colors.text}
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
              <View style={styles.gridCard} testID="calendar-grid">
                <View style={styles.weekdayRow}>
                  {WEEKDAY_LABELS.map((label, weekday) => (
                    <View key={label} style={styles.weekdayCell}>
                      <AppText
                        variant="caption"
                        weight="semibold"
                        style={{ color: weekdayTone(weekday) }}
                      >
                        {label}
                      </AppText>
                    </View>
                  ))}
                </View>
                {rows.map((week, rowIndex) => (
                  <View
                    key={week[0].key}
                    style={[styles.gridRow, rowIndex > 0 && styles.gridRowLine]}
                  >
                    {week.map((cell) => (
                      <DayCell
                        key={cell.key}
                        cell={cell}
                        items={byDate[cell.key] ?? []}
                        lanes={lanes}
                        monthRange={monthRange}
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
                <View style={styles.dayListHeader}>
                  <AppText variant="heading">
                    {formatLongDate(selectedKey)}
                  </AppText>
                  {selectedItems.length > 0 ? (
                    <AppText variant="label" tone="muted">
                      일정 {selectedItems.length}개
                    </AppText>
                  ) : null}
                </View>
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

/** 칸 안 막대 높이. 빈 줄도 같은 높이로 비워 두어 여러 날 막대가 줄 맞춰 이어진다. */
const BAR_HEIGHT = 18;

function DayCell({
  cell,
  items,
  lanes,
  monthRange,
  isToday,
  isSelected,
  dotMode,
  onPress,
}: {
  cell: MonthCell;
  items: ScheduleItem[];
  lanes: Record<string, number>;
  monthRange: { from: string; to: string };
  isToday: boolean;
  isSelected: boolean;
  dotMode: boolean;
  onPress: () => void;
}) {
  const label = `${formatLongDate(cell.key)}${items.length ? `, 일정 ${items.length}개` : ""}`;
  const laneOf = (item: ScheduleItem) =>
    lanes[item.id] ?? Number.MAX_SAFE_INTEGER;
  const slots = Array.from({ length: MAX_CHIPS }, (_, lane) =>
    items.find((item) => laneOf(item) === lane),
  );
  // 마지막으로 찬 줄까지만 자리를 둔다(아래쪽 빈 줄은 그리지 않는다).
  const usedSlots = slots.slice(
    0,
    slots.reduce((last, slot, index) => (slot ? index + 1 : last), 0),
  );
  const hidden = items.filter((item) => laneOf(item) >= MAX_CHIPS).length;
  const dots = items.slice(0, 3);

  const numberColor = isToday
    ? theme.colors.onPrimary
    : isSelected
      ? theme.colors.primaryStrong
      : weekdayTone(cell.weekday);

  return (
    <MotionPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={isSelected ? { selected: true } : {}}
      onPress={onPress}
      style={[styles.cell, dotMode ? styles.cellDot : styles.cellChip]}
      testID={`calendar-day-${cell.key}`}
    >
      <View
        style={[
          styles.dayNumber,
          isSelected && styles.dayNumberSelected,
          isToday && styles.dayNumberToday,
          !cell.inMonth && styles.outside,
        ]}
      >
        <AppText
          variant="label"
          weight="semibold"
          style={{ color: numberColor }}
        >
          {cell.day}
        </AppText>
      </View>

      {dotMode ? (
        <View style={styles.dots}>
          {dots.map((item) => (
            <View
              key={item.id}
              style={[styles.dot, { backgroundColor: scheduleColor(item) }]}
            />
          ))}
        </View>
      ) : (
        usedSlots.map((item, lane) => {
          if (!item)
            return <View key={`empty-${lane}`} style={styles.barSpace} />;
          // 시작일·주 첫날(일요일)·이달 1일에서 막대가 시작하고 제목을 쓴다.
          const starts =
            item.startDate === cell.key ||
            cell.weekday === 0 ||
            cell.key === monthRange.from;
          const ends =
            item.endDate === cell.key ||
            cell.weekday === 6 ||
            cell.key === monthRange.to;
          return (
            <View
              key={item.id}
              testID={`calendar-bar-${cell.key}-${item.id}`}
              style={[
                styles.bar,
                { backgroundColor: scheduleTint(item) },
                starts
                  ? [styles.barStart, { borderLeftColor: scheduleColor(item) }]
                  : styles.barJoinLeft,
                ends ? styles.barEnd : styles.barJoinRight,
              ]}
            >
              {starts ? (
                <AppText
                  numberOfLines={1}
                  variant="caption"
                  style={styles.barText}
                >
                  {item.title}
                </AppText>
              ) : null}
            </View>
          );
        })
      )}
      {/* 막대 모드는 줄 밖으로 밀린 일정 수, 점 모드는 점 3개를 넘는 일정 수. */}
      {(dotMode ? items.length - dots.length : hidden) > 0 ? (
        <AppText variant="caption" tone="muted" style={styles.more}>
          +{dotMode ? items.length - dots.length : hidden}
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
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  modeTabs: {
    marginHorizontal: theme.layout.screenX,
    marginBottom: theme.spacing[3],
  },
  weekdayRow: {
    flexDirection: "row",
    paddingVertical: theme.spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  weekdayCell: {
    flex: 1,
    alignItems: "center",
  },
  gridCard: {
    marginHorizontal: theme.layout.screenX,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    overflow: "hidden",
    ...theme.shadow.sm,
  },
  gridRow: {
    flexDirection: "row",
  },
  gridRowLine: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  cell: {
    flex: 1,
    minWidth: 0,
    paddingTop: theme.spacing[1],
    paddingBottom: theme.spacing[1],
    alignItems: "center",
    gap: 2,
  },
  cellChip: {
    minHeight: 76,
  },
  cellDot: {
    minHeight: 64,
  },
  dayNumber: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  dayNumberSelected: {
    backgroundColor: theme.colors.primarySubtle,
  },
  dayNumberToday: {
    backgroundColor: theme.colors.primary,
  },
  outside: {
    opacity: theme.opacity.disabled,
  },
  bar: {
    alignSelf: "stretch",
    height: BAR_HEIGHT,
    justifyContent: "center",
  },
  barSpace: {
    height: BAR_HEIGHT,
  },
  barStart: {
    marginLeft: 2,
    paddingLeft: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
  },
  barJoinLeft: {
    marginLeft: 0,
  },
  barEnd: {
    marginRight: 2,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
  },
  barJoinRight: {
    marginRight: 0,
  },
  barText: {
    // 칸 폭이 좁아(약 50pt) 막대 글자만 한 단계 작게 둔다. 큰 글씨 설정이면 점으로 바뀐다.
    fontSize: 11,
    lineHeight: 14,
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
    paddingTop: theme.spacing[6],
    gap: theme.spacing[3],
  },
  dayListHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: theme.spacing[2],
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
