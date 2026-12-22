import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import type { LifeStudyOverviewCourse } from "../../types/lifeStudy";
import { AppIcon, type AppIconName } from "../ui/app-icon";
import { AppText, BarFooter, ThinBar } from "../ui";
import { enrolledPercent, seatsLeft, seatsRunningLow } from "./lifeStudyFormat";

/** 카드 제목: "1기 생명의 삶". 기수는 강조색으로 앞에 둔다. 기수가 없으면 과정명만. */
export function CohortTitle({
  cohort,
  title,
  muted,
}: {
  cohort?: string;
  title: string;
  muted?: boolean;
}) {
  return (
    <AppText
      variant="body"
      weight="semibold"
      tone={muted ? "muted" : "primary"}
      numberOfLines={2}
    >
      {cohort ? (
        <AppText variant="body" weight="bold" tone={muted ? "muted" : "brand"}>
          {`${cohort} `}
        </AppText>
      ) : null}
      {title}
    </AppText>
  );
}

/** 아이콘 + 회색 글 한 줄(일정·사람·수료). */
export function MetaLine({
  icon,
  text,
  success,
  testID,
}: {
  icon: AppIconName;
  text: string;
  success?: boolean;
  testID?: string;
}) {
  return (
    <View style={styles.metaLine} testID={testID}>
      <AppIcon
        name={icon}
        size={14}
        color={success ? theme.colors.successIcon : theme.colors.textDisabled}
      />
      <AppText
        variant="label"
        tone={success ? "success" : "muted"}
        numberOfLines={1}
        style={styles.metaText}
      >
        {text}
      </AppText>
    </View>
  );
}

/**
 * 신청 인원 막대: "3 / 30명 신청" 과 (showSeats 면) "27자리 남음".
 * 자리가 얼마 안 남으면 막대와 남은 자리가 빨간색. 정원을 모르면 그리지 않는다.
 */
export function SeatBar({
  course,
  showSeats = true,
  testID,
}: {
  course: LifeStudyOverviewCourse;
  showSeats?: boolean;
  testID?: string;
}) {
  const percent = enrolledPercent(course);
  if (percent == null || course.capacity == null) return null;
  const seats = seatsLeft(course);
  const low = showSeats && seatsRunningLow(course);
  const enrolled = `${course.enrolledCount ?? 0} / ${course.capacity}명 신청`;
  return (
    <View style={styles.barBlock} testID={testID}>
      <ThinBar
        value={percent}
        tone={low ? "danger" : "primary"}
        label={enrolled}
      />
      <BarFooter
        left={enrolled}
        right={showSeats && seats != null ? `${seats}자리 남음` : undefined}
        rightTone={low ? "danger" : "brand"}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  metaLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[1],
    marginTop: 2,
  },
  metaText: {
    flexShrink: 1,
  },
  barBlock: {
    marginTop: theme.spacing[3],
  },
});
