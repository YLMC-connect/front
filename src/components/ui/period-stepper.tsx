import { AppIcon } from "@/components/ui/app-icon";
import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { theme } from "../../constants/theme";
import { useAnnounce } from "../../lib/announce";
import { AppText } from "./app-text";
import { MotionPressable } from "./motion";

/**
 * 날짜·달을 앞뒤로 넘기는 묶음: "‹ 2026년 12월 ›".
 * 화살표는 둥근 테두리 버튼(44)이고, 글자와 함께 가운데에 모아 둔다.
 * 화면 끝에 붙은 상단바 '‹ 뒤로' 와 헷갈리지 않게 하려는 모양이다.
 * 넘길 곳이 없으면 그 화살표는 흐리게 막는다.
 */
export function PeriodStepper({
  label,
  labelVariant = "heading",
  onPrev,
  onNext,
  prevDisabled = false,
  nextDisabled = false,
  prevLabel,
  nextLabel,
  style,
  testID,
  prevTestID,
  nextTestID,
  labelTestID,
}: {
  label: ReactNode;
  /** 가운데 글자 크기. 화면 제목급이면 title, 카드 안이면 body. */
  labelVariant?: "title" | "heading" | "body" | "label";
  onPrev: () => void;
  onNext: () => void;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
  /** 화살표 낭독 이름. 예: "이전 달", "다음 날짜". */
  prevLabel: string;
  nextLabel: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  prevTestID?: string;
  nextTestID?: string;
  labelTestID?: string;
}) {
  // 화살표를 누르면 바뀐 기간을 소리로 알린다.
  useAnnounce(typeof label === "string" ? label : undefined, {
    onlyChanges: true,
  });
  return (
    <View style={[styles.row, style]} testID={testID}>
      <StepperArrow
        direction="prev"
        accessibilityLabel={prevLabel}
        disabled={prevDisabled}
        onPress={onPrev}
        testID={prevTestID}
      />
      <AppText
        variant={labelVariant}
        weight={labelVariant === "title" ? undefined : "semibold"}
        numberOfLines={1}
        accessibilityLiveRegion="polite"
        style={styles.label}
        testID={labelTestID}
      >
        {label}
      </AppText>
      <StepperArrow
        direction="next"
        accessibilityLabel={nextLabel}
        disabled={nextDisabled}
        onPress={onNext}
        testID={nextTestID}
      />
    </View>
  );
}

function StepperArrow({
  direction,
  accessibilityLabel,
  disabled,
  onPress,
  testID,
}: {
  direction: "prev" | "next";
  accessibilityLabel: string;
  disabled: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <MotionPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={[styles.arrow, disabled ? styles.arrowDisabled : null]}
      testID={testID}
    >
      <AppIcon
        name={direction === "prev" ? "chevron-left" : "chevron-right"}
        size={22}
        color={theme.colors.text}
      />
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing[3],
  },
  label: {
    flexShrink: 1,
    textAlign: "center",
  },
  arrow: {
    width: theme.layout.touchTarget,
    height: theme.layout.touchTarget,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  arrowDisabled: {
    opacity: theme.opacity.disabled,
  },
});
