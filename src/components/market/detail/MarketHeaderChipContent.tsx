import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";
import type { AppTextTone } from "@/components/ui/app-text";
import { theme } from "../../../constants/theme";

/**
 * 사진이 끝나 가는 상단바 높이(`fadeLength`)만큼 스크롤하는 동안 0 → 1.
 * 사진 끝(`heroThreshold`)에 닿으면 1 이다.
 */
export function headerFadeProgress(
  offsetY: number,
  heroThreshold: number,
  fadeLength: number,
) {
  // UI 스레드에서 돈다. theme 같은 바깥 객체를 읽지 말고 숫자만 받는다.
  "worklet";
  const t = (offsetY - (heroThreshold - fadeLength)) / fadeLength;
  return Math.min(Math.max(t, 0), 1);
}

type Props = {
  /** 0 = 사진 위(어두운 알약 + 흰 글자), 1 = 사진을 지남(알약 없이 본문색 글자) */
  progress: SharedValue<number>;
  align: "start" | "end";
  children: (tint: string, tone: AppTextTone) => ReactNode;
};

/**
 * 나눔 상세 상단 알약 버튼 안쪽. 스크롤에 맞춰 알약 바탕은 서서히 빠지고
 * 글자는 흰색 → 본문색으로 겹쳐 바뀐다. 버튼 자리·크기는 그대로다.
 */
export function MarketHeaderChipContent({ progress, align, children }: Props) {
  const lightStyle = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
  }));
  const darkStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[styles.pill, lightStyle]}
        testID="market-header-chip-pill"
      />
      <Animated.View style={[styles.row, lightStyle]}>
        {children(theme.colors.onPrimary, "inverse")}
      </Animated.View>
      {/* 같은 글자를 본문색으로 한 벌 더 겹친다. 읽기 도구에는 한 번만 읽히게 숨긴다 */}
      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={[
          styles.row,
          styles.overlay,
          align === "end" ? styles.end : styles.start,
          darkStyle,
        ]}
      >
        {children(theme.colors.text, "primary")}
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  pill: {
    ...StyleSheet.absoluteFill,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.photoBadge,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    paddingHorizontal: theme.spacing["3"],
  },
  start: { justifyContent: "flex-start" },
  end: { justifyContent: "flex-end" },
});
