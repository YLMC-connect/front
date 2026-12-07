import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import type { LifeStudyOverviewCourse } from "../../types/lifeStudy";
import { AppIcon, type AppIconName } from "../ui/app-icon";
import { AppText } from "../ui";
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

/** 얇은 막대(4px). 글자는 아래 BarFooter 로 따로 둔다. */
export function ThinBar({
  value,
  tone = "primary",
  label,
  testID,
}: {
  /** 0~100 */
  value: number;
  tone?: "primary" | "danger";
  /** 읽기 도구용 이름 */
  label: string;
  testID?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
      style={styles.track}
      testID={testID}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${clamped}%`,
            backgroundColor:
              tone === "danger"
                ? theme.colors.dangerIcon
                : theme.colors.primary,
          },
        ]}
      />
    </View>
  );
}

/** 막대 아래 양끝 글: 왼쪽 회색, 오른쪽 강조(선택). */
export function BarFooter({
  left,
  right,
  rightTone = "brand",
}: {
  left?: string;
  right?: string;
  rightTone?: "brand" | "danger" | "muted";
}) {
  if (!left && !right) return null;
  return (
    <View style={styles.footer}>
      <AppText variant="caption" tone="muted" numberOfLines={1}>
        {left ?? ""}
      </AppText>
      {right ? (
        <AppText
          variant="caption"
          weight={rightTone === "muted" ? undefined : "semibold"}
          tone={rightTone}
          numberOfLines={1}
        >
          {right}
        </AppText>
      ) : null}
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
  track: {
    height: 4,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surfaceSubtle,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: theme.radius.full,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: theme.spacing[2],
    marginTop: theme.spacing[1],
  },
});
