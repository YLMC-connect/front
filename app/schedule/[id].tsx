import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { Screen } from "../../src/components/layout/Screen";
import {
  scheduleColor,
  schedulePeriodText,
  scheduleTimeText,
  scheduleTint,
} from "../../src/components/schedule/ScheduleParts";
import { AppIcon } from "../../src/components/ui/app-icon";
import {
  AppText,
  Button,
  Card,
  Empty,
  ErrorState,
  ListSkeleton,
  TopBar,
} from "../../src/components/ui";
import { FontSizeButton } from "../../src/components/font-size";
import { theme } from "../../src/constants/theme";
import { useMonthSchedules } from "../../src/hooks/useSchedules";
import { formatLongDate, parseDateKey } from "../../src/lib/calendar";
import { addScheduleToDeviceCalendar } from "../../src/services/deviceCalendar";
import { isScheduleEnabled } from "../../src/services/scheduleService";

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
        "캘린더를 열지 못했어요",
        "잠시 후 다시 시도해 주세요. 계속 안 되면 휴대폰 캘린더 앱을 확인해 주세요.",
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
    <Screen scroll={false} padded={false} testID="screen-schedule-detail">
      <TopBar
        title="일정"
        back
        onBack={goBack}
        right={<FontSizeButton testID="schedule-font-size" />}
      />
      {!isScheduleEnabled() ? (
        // 꺼짐이면 쿼리가 돌지 않아 로딩이 끝나지 않으므로 먼저 안내한다.
        <Empty
          icon="calendar"
          title="교회 일정을 준비하고 있어요"
          description="일정이 등록되면 여기에서 볼 수 있어요."
          style={styles.state}
          testID="schedule-detail-not-ready"
        />
      ) : query.isPending ? (
        <View style={styles.state}>
          <ListSkeleton rows={3} />
        </View>
      ) : query.isError || !item ? (
        <View style={styles.state}>
          <ErrorState
            message={
              query.isError
                ? "일정을 불러오지 못했어요."
                : "일정을 찾을 수 없어요. 지워졌거나 날짜가 바뀌었을 수 있어요."
            }
            onRetry={() => query.refetch()}
          />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.body}>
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

          <Card style={styles.infoCard}>
            <InfoRow
              icon="calendar"
              label="날짜"
              value={
                schedulePeriodText(item)
                  ? `${formatLongDate(item.startDate)}부터\n${formatLongDate(item.endDate)}까지`
                  : formatLongDate(item.startDate)
              }
            />
            <View style={styles.divider} />
            <InfoRow
              icon="schedule"
              label="시간"
              value={scheduleTimeText(item)}
            />
          </Card>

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
        </ScrollView>
      )}
    </Screen>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: "calendar" | "schedule";
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <AppIcon name={icon} size={22} color={theme.colors.primaryStrong} />
      </View>
      <View style={styles.infoText}>
        <AppText variant="label" tone="muted">
          {label}
        </AppText>
        <AppText variant="heading">{value}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
    gap: theme.spacing[3],
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing[3],
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primarySubtle,
  },
  infoText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
  },
  contentCard: {
    gap: theme.spacing[2],
  },
});
