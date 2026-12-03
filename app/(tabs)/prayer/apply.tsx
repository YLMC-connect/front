import { BlurTargetView } from "expo-blur";
import { RadioRow } from "@/components/ui/checkbox";
import { prayerApiErrorMessages } from "../../../src/constants/apiErrorMessages";
import { getApiErrorMessage } from "../../../src/lib/apiErrorMessage";
import { InfoBox } from "@/components/ui/info-box";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState, useRef } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/text";
import { Screen } from "../../../src/components/layout/Screen";
import {
  ConfirmDialog,
  FloatingBottomBar,
  GlassTopBar,
  useGlassTopBarScroll,
} from "../../../src/components/ui";
import { theme } from "../../../src/constants/theme";
import { useMemberMe } from "../../../src/hooks/useMember";
import { useCreatePrayerApplication } from "../../../src/hooks/usePrayers";
import type { PrayerPeriod, PrayerWeekday } from "../../../src/types/prayer";
import { PageScrollView } from "../../../src/components/ui/no-scroll-edge";

const days = ["월", "화", "수", "목", "금", "토"] as const;
type Day = (typeof days)[number];
const dayToYoil: Record<Day, number> = {
  월: 1,
  화: 2,
  수: 3,
  목: 4,
  금: 5,
  토: 6,
};
const dayNames: Record<Day, string> = {
  월: "월요일",
  화: "화요일",
  수: "수요일",
  목: "목요일",
  금: "금요일",
  토: "토요일",
};
const times = ["오전", "오후"] as const;
type Time = (typeof times)[number];

/** 기도 탭 '신청할 수 있는 기도방'에서 넘어오면 그 요일·시간을 미리 고른다. */
const weekdayToDay: Record<PrayerWeekday, Day> = {
  mon: "월",
  tue: "화",
  wed: "수",
  thu: "목",
  fri: "금",
  sat: "토",
};
const periodToTime: Record<PrayerPeriod, Time> = {
  morning: "오전",
  afternoon: "오후",
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function PrayerApplyScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ weekday?: string; period?: string }>();
  const { data: member } = useMemberMe();
  const [selectedDay, setSelectedDay] = useState<Day>(
    weekdayToDay[firstParam(params.weekday) as PrayerWeekday] ?? "월",
  );
  const [selectedTime, setSelectedTime] = useState<Time>(
    periodToTime[firstParam(params.period) as PrayerPeriod] ?? "오전",
  );
  const [confirming, setConfirming] = useState(false);
  const createApplication = useCreatePrayerApplication();
  const blurTarget = useRef<View | null>(null);
  const glass = useGlassTopBarScroll({ contentPaddingTop: theme.spacing[1] });
  const selectedLabel = `${dayNames[selectedDay]} ${selectedTime} 기도방`;
  const memberName = member?.name ?? "";
  const memberPhone = member?.phone ?? "";

  // 1단계: 요일·시간을 고르고 '다음' → 2단계: 확인 창에서 경고를 보고 신청한다.
  const handleNext = () => {
    if (!memberName || !memberPhone) {
      Alert.alert(
        "신청자 정보 없음",
        "이름 또는 전화번호를 불러오지 못했어요. 잠시 후 다시 시도하거나 마이페이지에서 전화번호를 등록해주세요.",
      );
      return;
    }
    setConfirming(true);
  };

  const handleSubmit = () => {
    setConfirming(false);
    createApplication.mutate(
      {
        yoil: dayToYoil[selectedDay],
        timeSlot: selectedTime === "오전" ? "AM" : "PM",
        applicantName: memberName,
        applicantPhone: memberPhone,
      },
      {
        onSuccess: () => {
          Alert.alert(
            "신청 완료",
            `${selectedLabel} 참여를 신청했어요. 관리자가 승인하면 내 기도방에 보여요.`,
            [{ text: "확인", onPress: () => router.back() }],
          );
        },
        onError: (err) => {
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

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        <BlurTargetView ref={blurTarget} style={styles.root}>
          <PageScrollView
            {...glass.scrollProps}
            contentContainerStyle={[styles.body, glass.contentStyle]}
          >
            <Text style={styles.heading}>요일과 시간을 골라 주세요</Text>
            <InfoBox
              description="승인 전에는 기도제목을 볼 수 없어요."
              style={styles.notice}
            />

            <View style={styles.stack}>
              <View>
                <Text style={styles.sectionLabel}>요일</Text>
                <View style={styles.optionStack}>
                  {days.map((day) => (
                    <RadioRow
                      key={day}
                      label={dayNames[day]}
                      selected={day === selectedDay}
                      onPress={() => setSelectedDay(day)}
                    />
                  ))}
                </View>
              </View>

              <View>
                <Text style={styles.sectionLabel}>시간</Text>
                <View style={styles.timeGrid}>
                  {times.map((time) => (
                    <RadioRow
                      accessibilityLabel={`${time} 기도방`}
                      key={time}
                      label={`${time} 기도방`}
                      onPress={() => setSelectedTime(time)}
                      selected={time === selectedTime}
                      style={styles.timeOption}
                    />
                  ))}
                </View>
              </View>
            </View>
          </PageScrollView>
        </BlurTargetView>
        <GlassTopBar
          title="기도방 참여 신청"
          close
          onBack={() => router.back()}
          blurTarget={blurTarget}
          fadeProgress={glass.fadeProgress}
          testID="prayer-apply-top-bar"
        />

        <FloatingBottomBar
          disabled={createApplication.isPending}
          label="다음"
          loading={createApplication.isPending}
          onPress={handleNext}
          testID="prayer-apply"
        />

        <ConfirmDialog
          visible={confirming}
          title={selectedLabel}
          message="한 번 신청하면 다시 신청할 수 없어요. 신청할까요?"
          confirmText="신청하기"
          cancelText="취소"
          onCancel={() => setConfirming(false)}
          onConfirm={handleSubmit}
        />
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
    marginBottom: theme.spacing[3],
    color: theme.colors.text,
    fontSize: theme.typography.heading.fontSize,
    lineHeight: theme.typography.heading.lineHeight,
    fontWeight: theme.fontWeight.bold,
  },
  notice: {
    marginBottom: theme.spacing[5],
  },
  stack: {
    gap: theme.spacing[5],
  },
  sectionLabel: {
    marginBottom: theme.spacing[2],
    color: theme.colors.text,
    fontSize: theme.typography.label.fontSize,
    lineHeight: theme.typography.label.lineHeight,
    fontWeight: theme.fontWeight.bold,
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
