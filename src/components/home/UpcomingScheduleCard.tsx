import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import { useSchedules } from "../../hooks/useSchedules";
import { formatShortDate, weekRange } from "../../lib/calendar";
import { filterSchedulesInRange } from "../../services/scheduleMapper";
import { isScheduleEnabled } from "../../services/scheduleService";
import type { ScheduleItem } from "../../types/schedule";
import { AppIcon } from "../ui/app-icon";
import { AppText } from "../ui/app-text";
import { MotionPressable } from "../ui/motion";
import { SegmentedTabs } from "../ui/navigation";
import { ListSkeleton } from "../ui/skeleton";

type WeekKey = "this" | "next";

/** 카드에 보일 최대 줄 수. 넘치면 "n개 더 보기"로 캘린더를 연다. */
const MAX_ROWS = 5;

export function ScheduleKindIcon({
  kind,
  size = 32,
}: {
  kind: ScheduleItem["kind"];
  size?: number;
}) {
  const birthday = kind === "birthday";
  return (
    <View
      style={[
        styles.kindIcon,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: birthday
            ? theme.colors.dangerSubtle
            : theme.colors.infoSubtle,
        },
      ]}
    >
      <AppIcon
        name={birthday ? "cake" : "calendar"}
        size={Math.round(size * 0.5)}
        color={birthday ? theme.colors.dangerIcon : theme.colors.infoIcon}
      />
    </View>
  );
}

/** 생일은 "생일", 일정은 시간·장소. */
export function scheduleMeta(item: ScheduleItem): string {
  if (item.kind === "birthday") return "생일";
  return [item.timeLabel, item.place].filter(Boolean).join(" · ");
}

export function UpcomingScheduleCard({ today = new Date() }: { today?: Date }) {
  const router = useRouter();
  const [week, setWeek] = useState<WeekKey>("this");
  const thisWeek = weekRange(today, 0);
  const nextWeek = weekRange(today, 1);
  const query = useSchedules({ from: thisWeek.from, to: nextWeek.to });

  const byWeek = useMemo(() => {
    const items = query.data ?? [];
    return {
      this: filterSchedulesInRange(items, thisWeek),
      next: filterSchedulesInRange(items, nextWeek),
    };
    // 주 범위는 날짜 문자열로만 바뀐다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.data, thisWeek.from, nextWeek.from]);

  // 서버 연결 전(꺼짐)이거나 불러오지 못하면 홈의 다른 카드처럼 숨긴다.
  if (!isScheduleEnabled() || query.isError) return null;

  const rows = byWeek[week];
  const openCalendar = () => router.push("/calendar");

  return (
    <View style={styles.card} testID="home-upcoming-schedule">
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <AppIcon
            name="calendar"
            size={20}
            color={theme.colors.primaryStrong}
          />
        </View>
        <AppText variant="heading" style={styles.headerTitle}>
          다가오는 일정
        </AppText>
        <MotionPressable
          accessibilityRole="button"
          accessibilityLabel="캘린더 열기"
          hitSlop={8}
          onPress={openCalendar}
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

      <SegmentedTabs
        items={[
          { key: "this", label: `이번 주 ${byWeek.this.length}` },
          { key: "next", label: `다음 주 ${byWeek.next.length}` },
        ]}
        active={week}
        onChange={setWeek}
        testIDPrefix="home-schedule-tab"
      />

      {query.isPending ? (
        <ListSkeleton rows={2} />
      ) : rows.length === 0 ? (
        <AppText
          variant="body"
          tone="muted"
          style={styles.empty}
          testID="home-schedule-empty"
        >
          {week === "this" ? "이번 주" : "다음 주"} 일정이 없어요.
        </AppText>
      ) : (
        <View>
          {rows.slice(0, MAX_ROWS).map((item, index) => (
            <View
              key={`${item.id}-${index}`}
              style={[styles.row, index > 0 && styles.rowDivider]}
              testID={`home-schedule-row-${item.id}`}
            >
              <ScheduleKindIcon kind={item.kind} />
              <View style={styles.rowText}>
                <AppText variant="body" weight="semibold" numberOfLines={2}>
                  {item.title}
                </AppText>
                {scheduleMeta(item) ? (
                  <AppText variant="label" tone="muted" numberOfLines={1}>
                    {scheduleMeta(item)}
                  </AppText>
                ) : null}
              </View>
              <View style={styles.dateChip}>
                <AppText variant="label" weight="semibold">
                  {formatShortDate(item.startDate)}
                </AppText>
              </View>
            </View>
          ))}
          {rows.length > MAX_ROWS ? (
            <MotionPressable
              accessibilityRole="button"
              onPress={openCalendar}
              style={styles.more}
              testID="home-schedule-more"
            >
              <AppText variant="label" weight="semibold" tone="brand">
                {rows.length - MAX_ROWS}개 더 보기
              </AppText>
            </MotionPressable>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: theme.layout.screenX,
    padding: theme.spacing[4],
    gap: theme.spacing[3],
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    ...theme.shadow.sm,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.sm,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primarySubtle,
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
    gap: theme.spacing[3],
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
  dateChip: {
    paddingHorizontal: theme.spacing[3],
    paddingVertical: theme.spacing[1],
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
  },
  more: {
    minHeight: theme.layout.touchTarget,
    alignItems: "center",
    justifyContent: "center",
  },
  kindIcon: {
    alignItems: "center",
    justifyContent: "center",
  },
});
