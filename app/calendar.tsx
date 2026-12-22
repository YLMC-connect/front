import { BlurTargetView } from "expo-blur";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState, useRef } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import { Screen } from "../src/components/layout/Screen";
import {
  SchedulePart,
  scheduleColor,
  scheduleHref,
  schedulePeriodText,
  scheduleTimeText,
  scheduleTint,
} from "../src/components/schedule/ScheduleParts";
import {
  AppText,
  Badge,
  Card,
  Empty,
  ErrorState,
  ListSkeleton,
  MotionPressable,
  SegmentedTabs,
  GlassTopBar,
  PeriodStepper,
  useGlassTopBarScroll,
} from "../src/components/ui";
import { theme } from "../src/constants/theme";
import { useMonthSchedules } from "../src/hooks/useSchedules";
import {
  WEEKDAY_LABELS,
  addDays,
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
import { PageScrollView } from "../src/components/ui/no-scroll-edge";
import { usePullRefresh } from "../src/hooks/usePullRefresh";
import { isQueryFailed } from "../src/lib/queryState";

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
  const blurTarget = useRef<View | null>(null);
  const pull = usePullRefresh(() => query.refetch());
  const glass = useGlassTopBarScroll();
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

  const rows = Array.from({ length: cells.length / 7 }, (_, row) =>
    cells.slice(row * 7, row * 7 + 7),
  );

  return (
    <Screen
      scroll={false}
      padded={false}
      applyTopInset={false}
      testID="screen-calendar"
    >
      <BlurTargetView ref={blurTarget} style={styles.root}>
        {!isScheduleEnabled() ? (
          <Empty
            icon="calendar"
            title="교회 일정을 준비하고 있어요"
            description="일정이 등록되면 여기에서 볼 수 있어요."
            style={[styles.state, glass.belowBarStyle]}
            testID="calendar-not-ready"
          />
        ) : isQueryFailed(query) ? (
          <View style={[styles.state, glass.belowBarStyle]}>
            <ErrorState
              message="일정을 불러오지 못했어요. 다시 시도해주세요."
              onRetry={() => query.refetch()}
            />
          </View>
        ) : (
          <PageScrollView
            {...glass.scrollProps}
            contentContainerStyle={[styles.scroll, glass.contentStyle]}
            refreshControl={
              <RefreshControl
                refreshing={pull.refreshing}
                onRefresh={pull.onRefresh}
                tintColor={theme.colors.primary}
                colors={[theme.colors.primary]}
                progressViewOffset={glass.progressViewOffset}
              />
            }
          >
            {/* "‹ 2026년 12월 ›" 를 가운데에 한 묶음으로 둔다. 화살표가 화면 끝(상단 '뒤로' 아래)에 붙지 않게. */}
            <PeriodStepper
              label={`${month.year}년 ${month.month + 1}월`}
              labelVariant="title"
              onPrev={() => moveMonth(-1)}
              onNext={() => moveMonth(1)}
              prevLabel="이전 달"
              nextLabel="다음 달"
              style={styles.monthHeader}
              testID="calendar-month-header"
              prevTestID="calendar-prev-month"
              nextTestID="calendar-next-month"
              labelTestID="calendar-month-label"
            />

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
                  <Empty
                    size="section"
                    title="이번 달 일정이 없어요"
                    testID="calendar-list-empty"
                  />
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
                        {dateKey === todayKey ? (
                          <Badge solid>오늘</Badge>
                        ) : null}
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
                <Card style={styles.gridCard} testID="calendar-grid">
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
                      style={[
                        styles.gridRow,
                        rowIndex > 0 && styles.gridRowLine,
                      ]}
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
                </Card>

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
                    <Empty
                      size="section"
                      title="이날은 일정이 없어요"
                      actionLabel="이달 목록"
                      onAction={() => setMode("list")}
                      testID="calendar-day-empty"
                    />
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
          </PageScrollView>
        )}
      </BlurTargetView>
      <GlassTopBar
        blurTarget={blurTarget}
        testID="calendar-top-bar"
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
    </Screen>
  );
}

/** 날짜별 일정 한 줄: 시각 · 제목 · 기간 · 부서(색 점). 누르면 상세. */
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
      accessibilityLabel={[scheduleTimeText(item), item.title, period]
        .filter(Boolean)
        .join(", ")}
      style={styles.row}
      testID={testID}
    >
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
    </Card>
  );
}

/**
 * 칸 안 막대 높이. 빈 줄도 같은 높이로 비워 두어 여러 날 막대가 줄 맞춰 이어진다.
 * 막대 글자는 caption(13/18). 글자 배율이 점 모드 문턱(1.1) 아래에서 조금 커져도 잘리지 않게 2 를 더 둔다.
 */
const BAR_HEIGHT = theme.typography.caption.lineHeight + 2;

/** 이 칸에서 시작하는 막대가 덮는 날 수. 그 주 토요일과 이달 마지막 날을 넘지 않는다. */
function barDays(cell: MonthCell, item: ScheduleItem, monthEnd: string) {
  const start = parseDateKey(cell.key);
  if (!start) return 1;
  let days = 1;
  while (days < 7 - cell.weekday) {
    const next = toDateKey(addDays(start, days));
    if (next > item.endDate || next > monthEnd) break;
    days += 1;
  }
  return days;
}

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
  const label = `${formatLongDate(cell.key)}${isToday ? ", 오늘" : ""}${items.length ? `, 일정 ${items.length}개` : ""}`;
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
          // 막대는 시작 칸이 그 주 끝까지 한 번에 그린다. 칸마다 나눠 그리면 제목이 첫 칸 너비에서 잘린다.
          if (!starts) return <View key={item.id} style={styles.barSpace} />;
          const days = barDays(cell, item, monthRange.to);
          return (
            <View
              key={item.id}
              pointerEvents="none"
              testID={`calendar-bar-${cell.key}-${item.id}`}
              style={[styles.barTrack, { width: `${days * 100}%` }]}
            >
              <View
                style={[styles.bar, { backgroundColor: scheduleTint(item) }]}
              >
                <AppText numberOfLines={1} variant="caption">
                  {item.title}
                </AppText>
              </View>
            </View>
          );
        })
      )}
      {/* 막대 모드는 줄 밖으로 밀린 일정 수, 점 모드는 점 3개를 넘는 일정 수. */}
      {(dotMode ? items.length - dots.length : hidden) > 0 ? (
        <AppText variant="caption" tone="muted">
          +{dotMode ? items.length - dots.length : hidden}
        </AppText>
      ) : null}
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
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
    paddingHorizontal: theme.layout.screenX,
    paddingVertical: theme.spacing[2],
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
    padding: 0,
    overflow: "hidden",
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
  // 칸 높이는 그 주에 그린 막대(점) 수만큼만 늘어난다. 막대 없는 주는 날짜 줄만(누름 영역 44 는 지킨다).
  cellChip: {
    minHeight: theme.layout.touchTarget,
  },
  cellDot: {
    minHeight: theme.layout.touchTarget,
  },
  dayNumber: {
    width: 30,
    height: 30,
    borderRadius: theme.radius.full,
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
  barTrack: {
    alignSelf: "flex-start",
    height: BAR_HEIGHT,
    paddingHorizontal: 2,
  },
  bar: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  barSpace: {
    height: BAR_HEIGHT,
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
  dayList: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[4],
    gap: theme.spacing[3],
  },
  dayListHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: theme.spacing[2],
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
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
});
