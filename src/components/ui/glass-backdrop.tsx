import { BlurView } from "expo-blur";
import type { RefObject } from "react";
import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";

/**
 * 머리글·상단바 뒤 반투명 유리. 배경색을 72% 깔아 뒤로 지나가는 내용이 흐리게 비친다(86% 는 비침이 거의 보이지 않았다).
 */
export function GlassBackdrop({
  blurTarget,
  intensity = 48,
  testID,
  tintColor = theme.colors.bg,
  tintOpacity = 0.72,
}: {
  blurTarget?: RefObject<View | null>;
  intensity?: number;
  testID: string;
  tintColor?: string;
  tintOpacity?: number;
}) {
  return (
    <>
      <BlurView
        blurMethod="dimezisBlurViewSdk31Plus"
        blurTarget={blurTarget}
        intensity={intensity}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        testID={`${testID}-blur`}
        tint="light"
      />
      <View
        pointerEvents="none"
        style={[
          styles.tint,
          { backgroundColor: tintColor, opacity: tintOpacity },
        ]}
        testID={`${testID}-tint`}
      />
    </>
  );
}

const styles = StyleSheet.create({
  tint: {
    ...StyleSheet.absoluteFill,
  },
});
