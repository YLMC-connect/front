import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { theme } from "../../constants/theme";

/** 빛 한 번이 왼쪽 끝에서 오른쪽 끝까지 지나가는 시간. */
export const SHIMMER_DURATION = 1200;
/** 지나가는 빛 띠의 폭(상자 폭 대비). */
const SHIMMER_BAND_RATIO = 0.6;
const SHIMMER_COLORS = [
  theme.colors.surfaceSubtle,
  theme.colors.surface,
  theme.colors.surfaceSubtle,
] as const;

/**
 * 불러오는 중 자리 상자. 회색(surface-subtle) 위로 밝은 빛 띠가 왼쪽에서 오른쪽으로
 * 지나간다(shimmer). 동작 줄이기 설정이면 빛 없이 멈춘 회색 상자.
 */
export function Skeleton({
  width = "100%",
  height,
  radius = theme.radius.sm,
  style,
  testID,
}: {
  width?: ViewStyle["width"];
  height: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const reduceMotion = useReducedMotion();
  const [boxWidth, setBoxWidth] = useState(0);
  const progress = useSharedValue(0);
  const band = boxWidth * SHIMMER_BAND_RATIO;

  useEffect(() => {
    if (reduceMotion || boxWidth <= 0) {
      cancelAnimation(progress);
      progress.set(0);
      return;
    }
    progress.set(0);
    progress.set(
      withRepeat(
        withTiming(1, { duration: SHIMMER_DURATION, easing: Easing.linear }),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(progress);
  }, [boxWidth, progress, reduceMotion]);

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -band + progress.value * (boxWidth + band) }],
  }));

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={testID}
      onLayout={(event) => {
        const next = event.nativeEvent.layout.width;
        if (!Number.isFinite(next) || next <= 0) return;
        setBoxWidth((current) => (current === next ? current : next));
      }}
      style={[styles.skeleton, { width, height, borderRadius: radius }, style]}
    >
      {reduceMotion ? null : (
        <Animated.View
          pointerEvents="none"
          testID={testID ? `${testID}-shimmer` : undefined}
          style={[styles.shimmer, { width: band }, shimmerStyle]}
        >
          <LinearGradient
            colors={SHIMMER_COLORS}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
    </View>
  );
}

/**
 * 목록 불러오는 중. ListRow 와 같은 모양: 썸네일 88(radius-md), 위아래 16, 좌우 20,
 * 간격 12, 제목 두 줄(17/26) + 메타 한 줄(13/18).
 */
export function ListSkeleton({
  rows = 3,
  thumbnail = true,
  testID = "list-skeleton",
}: {
  rows?: number;
  thumbnail?: boolean;
  testID?: string;
}) {
  return (
    <View
      accessibilityLabel="콘텐츠 불러오는 중"
      accessibilityRole="progressbar"
      testID={testID}
      style={styles.list}
    >
      {Array.from({ length: rows }, (_, index) => (
        <View
          key={index}
          style={[styles.row, index < rows - 1 ? styles.divider : null]}
          testID={`${testID}-row`}
        >
          {thumbnail ? (
            <Skeleton
              width={theme.layout.listThumb}
              height={theme.layout.listThumb}
              radius={theme.radius.md}
              testID={`${testID}-thumb`}
            />
          ) : null}
          <View style={styles.lines}>
            <Skeleton width="100%" height={TITLE_BAR} />
            <Skeleton width="64%" height={TITLE_BAR} />
            <Skeleton width="40%" height={META_BAR} style={styles.meta} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** 제목(body 17/26)·메타(caption 13/18) 글자 높이에 맞춘 막대 높이. */
const TITLE_BAR = theme.typography.body.fontSize;
const META_BAR = theme.typography.caption.fontSize;

const styles = StyleSheet.create({
  skeleton: {
    overflow: "hidden",
    backgroundColor: theme.colors.surfaceSubtle,
  },
  shimmer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
  },
  list: { width: "100%" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.layout.listGap,
    paddingVertical: theme.spacing["4"],
    paddingHorizontal: theme.layout.screenX,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  lines: {
    flex: 1,
    // 제목 줄 사이(26-17=9)를 글자 줄 높이처럼 띄운다.
    gap: theme.typography.body.lineHeight - theme.typography.body.fontSize,
  },
  meta: {
    marginTop: theme.spacing["1"],
  },
});
