import { LinearGradient } from "expo-linear-gradient";
import type { ComponentProps, RefObject } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  type SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { theme } from "../../constants/theme";
import { useScaleHeightForFont } from "../../lib/fontScale";
import { GlassBackdrop } from "./glass-backdrop";
import { TopBar } from "./navigation";
import {
  HEADER_BOTTOM_FADE_COLORS,
  HEADER_BOTTOM_FADE_HEIGHT,
  SCREEN_HEADER_VERTICAL_PADDING,
} from "./screen-header";

/**
 * 반투명 유리 상단바 높이(안전 영역 + 위 여백 20 + 상단바). 본문 스크롤 위 여백에 더한다.
 * `Screen` 은 `applyTopInset={false}` 로 두고, 본문이 이 높이만큼 아래에서 시작하게 한다.
 */
export function useGlassTopBarInset() {
  const insets = useSafeAreaInsets();
  const scaleHeight = useScaleHeightForFont();
  return (
    insets.top +
    SCREEN_HEADER_VERTICAL_PADDING +
    scaleHeight(theme.size.topbarHeight)
  );
}

/**
 * 탭 머리글처럼 본문이 아래로 지나가며 흐려 보이는 반투명 상단바.
 * 화면 맨 위에 떠 있고(안전 영역 포함), 아래 가장자리 그라데이션은
 * `fadeProgress`(0~1, 보통 스크롤 위치)를 따라 진해진다. 맨 위에서는 첫 내용을 덮지 않는다.
 */
export function GlassTopBar({
  blurTarget,
  fadeProgress,
  testID = "glass-top-bar",
  ...topBarProps
}: Omit<ComponentProps<typeof TopBar>, "bottomFade" | "overPhoto"> & {
  blurTarget?: RefObject<View | null>;
  fadeProgress: SharedValue<number>;
}) {
  const insets = useSafeAreaInsets();
  const fadeStyle = useAnimatedStyle(() => ({
    opacity: fadeProgress.value,
  }));

  return (
    <View
      style={[
        styles.wrap,
        { paddingTop: insets.top + SCREEN_HEADER_VERTICAL_PADDING },
      ]}
      testID={testID}
    >
      <GlassBackdrop blurTarget={blurTarget} testID={`${testID}-glass`} />
      <TopBar {...topBarProps} bottomFade={false} />
      <Animated.View
        pointerEvents="none"
        style={[styles.fade, fadeStyle]}
        testID={`${testID}-fade`}
      >
        <LinearGradient
          colors={HEADER_BOTTOM_FADE_COLORS}
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: theme.zIndex.header,
  },
  fade: {
    position: "absolute",
    left: 0,
    right: 0,
    top: "100%",
    height: HEADER_BOTTOM_FADE_HEIGHT,
  },
});
