import { BlurTargetView } from "expo-blur";
import { router, useLocalSearchParams } from "expo-router";
import { useState, useRef } from "react";
import { Alert, RefreshControl, StyleSheet, View } from "react-native";
import { Screen } from "../../src/components/layout/Screen";
import {
  scheduleColor,
  scheduleDateRangeText,
  scheduleDurationText,
  scheduleStartsInText,
  scheduleTimeText,
  scheduleTint,
} from "../../src/components/schedule/ScheduleParts";
import {
  AppText,
  Badge,
  Button,
  Card,
  Empty,
  ErrorState,
  ListSkeleton,
  GlassTopBar,
  useGlassTopBarScroll,
} from "../../src/components/ui";
import { FontSizeButton } from "../../src/components/font-size";
import { theme } from "../../src/constants/theme";
import { useMonthSchedules } from "../../src/hooks/useSchedules";
import { parseDateKey, toDateKey } from "../../src/lib/calendar";
import { addScheduleToDeviceCalendar } from "../../src/services/deviceCalendar";
import { isScheduleEnabled } from "../../src/services/scheduleService";
import type { ScheduleItem } from "../../src/types/schedule";
import { PageScrollView } from "../../src/components/ui/no-scroll-edge";
import { usePullRefresh } from "../../src/hooks/usePullRefresh";

function firstParam(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

/**
 * 일정 상세. 서버에 상세 API 가 없어 `date` 가 속한 달 목록을 받아 id 로 찾는다
 * (같은 달 캐시가 있으면 다시 부르지 않는다).
 */
export default function ScheduleDetailScreen() {
  const params = useLocalSearchParams<{ id?: string; date?: string }>();
  const id = firstParam(params.id);
  const date = parseDateKey(firstParam(params.date)) ?? new Date();
  const query = useMonthSchedules(date.getFullYear(), date.getMonth() + 1);
  const item = query.data?.find((schedule) => schedule.id === id);
  const blurTarget = useRef<View | null>(null);
  const pull = usePullRefresh(() => query.refetch());
  const glass = useGlassTopBarScroll({
    contentPaddingTop: theme.layout.screenX,
    refreshable: true,
  });

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const addToCalendar = async () => {
    if (!item || saving) return;
    setSaving(true);
    try {
      const action = await addScheduleToDeviceCalendar(item);
      // iOS 는 저장했을 때만 saved, Android 는 결과를 알 수 없어 done.
      if (action === "saved") setSaved(true);
    } catch {
      Alert.alert(
        "캘린더 추가 실패",
        "캘린더를 열지 못했어요. 잠시 후 다시 시도해주세요. 계속 안 되면 휴대폰 캘린더 앱을 확인해주세요.",
      );
    } finally {
      setSaving(false);
    }
  };

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/calendar");
  };

  return (
    <Screen
      scroll={false}
      padded={false}
      applyTopInset={false}
      testID="screen-schedule-detail"
    >
      <BlurTargetView ref={blurTarget} style={styles.root}>
        {!isScheduleEnabled() ? (
          // 꺼짐이면 쿼리가 돌지 않아 로딩이 끝나지 않으므로 먼저 안내한다.
          <Empty
            icon="calendar"
            title="교회 일정을 준비하고 있어요"
            description="일정이 등록되면 여기에서 볼 수 있어요."
            style={[styles.state, glass.belowBarStyle]}
            testID="schedule-detail-not-ready"
          />
        ) : query.isPending ? (
          <View style={[styles.state, glass.belowBarStyle]}>
            <ListSkeleton rows={3} />
          </View>
        ) : query.isError || !item ? (
          <View style={[styles.state, glass.belowBarStyle]}>
            <ErrorState
              message={
                query.isError
                  ? "일정을 불러오지 못했어요. 다시 시도해주세요."
                  : "일정을 찾을 수 없어요. 지워졌거나 날짜가 바뀌었을 수 있어요."
              }
              onRetry={() => query.refetch()}
            />
          </View>
        ) : (
          <PageScrollView
            {...glass.scrollProps}
            contentContainerStyle={[styles.body, glass.contentStyle]}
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
            <View style={styles.titleBlock}>
              {item.partName ? (
                <View
                  style={[styles.part, { backgroundColor: scheduleTint(item) }]}
                >
                  <View
                    style={[
                      styles.partDot,
                      { backgroundColor: scheduleColor(item) },
                    ]}
                  />
                  <AppText variant="label" weight="semibold">
                    {item.partName}
                  </AppText>
                </View>
              ) : null}
              <AppText variant="display" testID="schedule-detail-title">
                {item.title}
              </AppText>
            </View>

            <WhenCard item={item} />

            {item.description ? (
              <Card style={styles.contentCard}>
                <AppText variant="label" tone="muted">
                  내용
                </AppText>
                <AppText variant="body" testID="schedule-detail-content">
                  {item.description}
                </AppText>
              </Card>
            ) : null}

            <Button
              icon="calendar"
              size="lg"
              variant={saved ? "secondary" : "primary"}
              loading={saving}
              onPress={() => void addToCalendar()}
              accessibilityLabel="내 캘린더에 추가"
              testID="schedule-detail-add-calendar"
            >
              {saved ? "내 캘린더에 저장했어요" : "내 캘린더에 추가"}
            </Button>
          </PageScrollView>
        )}
      </BlurTargetView>
      <GlassTopBar
        title="교회 일정"
        back
        onBack={goBack}
        right={<FontSizeButton testID="schedule-font-size" />}
        blurTarget={blurTarget}
      />
    </Screen>
  );
}

/** '언제' 한 칸: 날짜(기간) · 시간과 며칠 동안 · 시작 전이면 남은 날. */
function WhenCard({ item }: { item: ScheduleItem }) {
  const startsIn = scheduleStartsInText(item, toDateKey(new Date()));
  const detail = [scheduleTimeText(item), scheduleDurationText(item)]
    .filter(Boolean)
    .join(" · ");
  return (
    <Card style={styles.infoCard} testID="schedule-detail-when">
      <AppText variant="label" tone="muted">
        언제
      </AppText>
      <AppText variant="heading" testID="schedule-detail-date">
        {scheduleDateRangeText(item)}
      </AppText>
      <AppText variant="body" testID="schedule-detail-time">
        {detail}
      </AppText>
      {startsIn ? (
        <View style={styles.startsIn} testID="schedule-detail-starts-in">
          <Badge tone="success">{startsIn}</Badge>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  state: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[6],
  },
  body: {
    padding: theme.layout.screenX,
    paddingBottom: theme.spacing[12],
    gap: theme.spacing[4],
  },
  titleBlock: {
    gap: theme.spacing[3],
  },
  part: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    paddingHorizontal: theme.spacing[3],
    paddingVertical: theme.spacing[1],
    borderRadius: theme.radius.full,
  },
  partDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  infoCard: {
    gap: theme.spacing[1],
  },
  startsIn: {
    marginTop: theme.spacing[1],
  },
  contentCard: {
    gap: theme.spacing[2],
  },
});
