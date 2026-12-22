import { BlurTargetView } from "expo-blur";
import { RadioRow } from "@/components/ui/checkbox";
import { prayerApiErrorMessages } from "../../../src/constants/apiErrorMessages";
import { getApiErrorMessage } from "../../../src/lib/apiErrorMessage";
import { InfoBox } from "@/components/ui/info-box";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState, useRef } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Screen } from "../../../src/components/layout/Screen";
import {
  AppText,
  ConfirmDialog,
  Empty,
  ErrorState,
  FloatingBottomBar,
  Toast,
  GlassTopBar,
  ListSkeleton,
  useGlassTopBarScroll,
} from "../../../src/components/ui";
import { theme } from "../../../src/constants/theme";
import {
  useAndroidBottomInset,
  withBottomInset,
} from "../../../src/hooks/useAndroidBottomInset";
import { useMemberMe } from "../../../src/hooks/useMember";
import {
  useCreatePrayerApplication,
  usePrayerOpenCohorts,
  usePrayerOverview,
} from "../../../src/hooks/usePrayers";
import { isQueryFailed, isQueryOffline } from "../../../src/lib/queryState";
import type { PrayerPeriod, PrayerWeekday } from "../../../src/types/prayer";
import { PageScrollView } from "../../../src/components/ui/no-scroll-edge";

/** 신청을 마치면 토스트를 이만큼 보인 뒤 이전 화면으로 돌아간다. */
const LEAVE_AFTER_TOAST_MS = 1500;

/** 화면에 늘어놓는 순서. 서버 `yoil` 은 월=1 … 토=6. */
const weekdays: readonly { key: PrayerWeekday; label: string; yoil: number }[] =
  [
    { key: "mon", label: "월요일", yoil: 1 },
    { key: "tue", label: "화요일", yoil: 2 },
    { key: "wed", label: "수요일", yoil: 3 },
    { key: "thu", label: "목요일", yoil: 4 },
    { key: "fri", label: "금요일", yoil: 5 },
    { key: "sat", label: "토요일", yoil: 6 },
  ];
const periods: readonly { key: PrayerPeriod; label: string }[] = [
  { key: "morning", label: "오전" },
  { key: "afternoon", label: "오후" },
];

type Slot = { weekday: PrayerWeekday; period: PrayerPeriod };

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function weekdayIndex(weekday: PrayerWeekday) {
  return weekdays.findIndex((item) => item.key === weekday);
}

function periodIndex(period: PrayerPeriod) {
  return periods.findIndex((item) => item.key === period);
}

export default function PrayerApplyScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ weekday?: string; period?: string }>();
  const memberQuery = useMemberMe();
  const member = memberQuery.data;
  const openQuery = usePrayerOpenCohorts();
  const overviewQuery = usePrayerOverview();
  // 이미 참여 중이거나 승인을 기다리는 방은 고를 수 없다.
  const pendingRooms =
    overviewQuery.data?.rooms.filter((room) => room.status === "pending") ?? [];
  const slots: Slot[] = (openQuery.data ?? []).filter(
    (room) =>
      !room.joined &&
      !pendingRooms.some(
        (pending) =>
          pending.weekday === room.weekday && pending.period === room.period,
      ),
  );
  const isOpen = (weekday: PrayerWeekday, period?: PrayerPeriod) =>
    slots.some(
      (slot) => slot.weekday === weekday && (!period || slot.period === period),
    );
  // 기도 탭에서 고른 방으로 시작하고, 없거나 닫혔으면 열려 있는 첫 시간을 고른다.
  const [picked, setPicked] = useState<Slot>({
    weekday: firstParam(params.weekday) as PrayerWeekday,
    period: firstParam(params.period) as PrayerPeriod,
  });
  // 신청을 마치면 목록이 새로 와 그 방이 빠지므로, 고른 것을 붙잡아 둔다.
  const [applied, setApplied] = useState<Slot>();
  const selected: Slot | undefined =
    applied ??
    slots.find(
      (slot) =>
        slot.weekday === picked.weekday && slot.period === picked.period,
    ) ??
    slots.find((slot) => slot.weekday === picked.weekday) ??
    [...slots].sort(
      (one, other) =>
        weekdayIndex(one.weekday) - weekdayIndex(other.weekday) ||
        periodIndex(one.period) - periodIndex(other.period),
    )[0];
  const [confirming, setConfirming] = useState(false);
  const [doneMessage, setDoneMessage] = useState<string>();

  // 신청을 마치면 이 화면에서 토스트를 잠깐 보이고 이전 화면으로 돌아간다.
  useEffect(() => {
    if (!doneMessage) return;
    const timer = setTimeout(() => router.back(), LEAVE_AFTER_TOAST_MS);
    return () => clearTimeout(timer);
  }, [doneMessage, router]);
  const createApplication = useCreatePrayerApplication();
  const blurTarget = useRef<View | null>(null);
  const glass = useGlassTopBarScroll({ contentPaddingTop: theme.spacing[1] });
  const androidBottomInset = useAndroidBottomInset();
  const selectedDay = weekdays.find((item) => item.key === selected?.weekday);
  const selectedLabel = selected
    ? `${selectedDay?.label} ${periods[periodIndex(selected.period)]?.label} 기도방`
    : "";
  const memberName = member?.name ?? "";
  const memberPhone = member?.phone ?? "";

  // 로그인 직후의 회원 정보는 전화번호가 없는 자리 표시라, 진짜 정보가 올 때까지 받는 중으로 본다.
  const memberState = {
    ...memberQuery,
    isPending: memberQuery.isPending || memberQuery.isPlaceholderData,
  };
  const queries = [memberState, openQuery, overviewQuery];
  // 인터넷이 끊겨 멈춘 것은 로딩이 아니라 오류로 알린다.
  const isLoading = queries.some(
    (query) => query.isPending && !isQueryOffline(query),
  );
  // 내 기도방 목록은 못 받아도 신청할 수 있다(겹치면 서버가 거절한다).
  const failedQuery = queries.find(
    (query) =>
      isQueryOffline(query) ||
      (query !== overviewQuery && (isQueryFailed(query) || !query.data)),
  );

  const handleSubmit = () => {
    if (!selected || !selectedDay || createApplication.isPending) return;
    createApplication.mutate(
      {
        yoil: selectedDay.yoil,
        timeSlot: selected.period === "morning" ? "AM" : "PM",
        applicantName: memberName,
        applicantPhone: memberPhone,
      },
      {
        onSuccess: () => {
          setConfirming(false);
          setApplied(selected);
          setDoneMessage(`${selectedLabel} 참여를 신청했어요`);
        },
        onError: (err) => {
          setConfirming(false);
          Alert.alert(
            "신청 실패",
            getApiErrorMessage(
              err,
              prayerApiErrorMessages,
              "기도방 참여를 신청하지 못했어요. 다시 시도해주세요.",
            ),
          );
        },
      },
    );
  };

  // 신청했다는 안내가 떠 있는 동안에는 고르기 화면을 그대로 둔다.
  const blocked = doneMessage ? null : isLoading ? (
    <View style={styles.blocked} testID="prayer-apply-loading">
      <ListSkeleton rows={4} thumbnail={false} />
    </View>
  ) : failedQuery ? (
    <View style={styles.blocked}>
      <ErrorState
        message="신청 정보를 불러오지 못했어요. 다시 시도해주세요."
        error={failedQuery.error}
        onRetry={() => {
          void memberQuery.refetch();
          void openQuery.refetch();
          void overviewQuery.refetch();
        }}
        testID="prayer-apply-error"
      />
    </View>
  ) : !selected ? (
    <View style={styles.blocked}>
      <Empty
        icon="calendar"
        title="지금은 신청할 수 있는 기도방이 없어요"
        description="다음 기도방 신청이 열리면 신청할 수 있어요."
        testID="prayer-apply-empty"
      />
    </View>
  ) : !memberName || !memberPhone ? (
    <View style={styles.blocked}>
      <Empty
        icon="person-outline"
        title="연락처를 먼저 등록해주세요"
        description="기도방 안내를 드리려면 연락처가 필요해요."
        actionLabel="프로필 수정"
        onAction={() => router.push("/mypage/edit")}
        testID="prayer-apply-no-phone"
      />
    </View>
  ) : null;

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        {blocked ? (
          <View style={[styles.root, glass.belowBarStyle]}>{blocked}</View>
        ) : (
          <BlurTargetView ref={blurTarget} style={styles.root}>
            <PageScrollView
              {...glass.scrollProps}
              contentContainerStyle={[
                withBottomInset(styles.body, androidBottomInset),
                glass.contentStyle,
              ]}
            >
              <AppText variant="heading" style={styles.heading}>
                요일과 시간을 골라주세요
              </AppText>
              <AppText variant="label" tone="muted" style={styles.hint}>
                흐린 칸은 지금 신청할 수 없어요.
              </AppText>
              <InfoBox
                description="승인 전에는 기도제목을 볼 수 없어요."
                style={styles.notice}
              />

              <View style={styles.stack}>
                <View>
                  <AppText
                    variant="label"
                    weight="bold"
                    style={styles.sectionLabel}
                  >
                    요일
                  </AppText>
                  <View style={styles.optionStack}>
                    {weekdays.map((day) => (
                      <RadioRow
                        key={day.key}
                        label={day.label}
                        disabled={!isOpen(day.key)}
                        selected={day.key === selected?.weekday}
                        onPress={() =>
                          setPicked({
                            weekday: day.key,
                            period: selected?.period ?? "morning",
                          })
                        }
                        testID={`prayer-apply-day-${day.key}`}
                      />
                    ))}
                  </View>
                </View>

                <View>
                  <AppText
                    variant="label"
                    weight="bold"
                    style={styles.sectionLabel}
                  >
                    시간
                  </AppText>
                  <View style={styles.timeGrid}>
                    {periods.map((time) => (
                      <RadioRow
                        key={time.key}
                        label={`${time.label} 기도방`}
                        disabled={
                          !selected || !isOpen(selected.weekday, time.key)
                        }
                        onPress={() => {
                          if (selected)
                            setPicked({ ...selected, period: time.key });
                        }}
                        selected={time.key === selected?.period}
                        style={styles.timeOption}
                        testID={`prayer-apply-time-${time.key}`}
                      />
                    ))}
                  </View>
                </View>
              </View>
            </PageScrollView>
          </BlurTargetView>
        )}
        <GlassTopBar
          title="기도방 참여 신청"
          back
          onBack={() => router.back()}
          blurTarget={blurTarget}
          testID="prayer-apply-top-bar"
        />

        {blocked ? null : (
          <FloatingBottomBar
            disabled={Boolean(doneMessage)}
            label="다음"
            onPress={() => setConfirming(true)}
            testID="prayer-apply"
          />
        )}

        <ConfirmDialog
          visible={confirming}
          loading={createApplication.isPending}
          title={selectedLabel}
          message="관리자 승인을 기다려야 해요. 취소해도 다시 신청할 수 있어요."
          confirmText="신청하기"
          cancelText="취소"
          onCancel={() => setConfirming(false)}
          onConfirm={handleSubmit}
        />
        <Toast message={doneMessage} offset={140} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  body: {
    flexGrow: 1,
    paddingHorizontal: theme.layout.screenX,
    paddingBottom: 118,
  },
  heading: {
    marginBottom: theme.spacing[1],
  },
  hint: {
    marginBottom: theme.spacing[3],
  },
  blocked: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: theme.layout.screenX,
  },
  notice: {
    marginBottom: theme.spacing[5],
  },
  stack: {
    gap: theme.spacing[5],
  },
  sectionLabel: {
    marginBottom: theme.spacing[2],
  },
  optionStack: {
    gap: theme.spacing[2],
  },
  timeGrid: {
    flexDirection: "row",
    gap: theme.spacing[3],
  },
  timeOption: {
    flex: 1,
  },
});
