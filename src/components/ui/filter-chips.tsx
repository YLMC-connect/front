import { useEffect, useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  type StyleProp,
  View,
  type ViewStyle,
} from "react-native";
import { Text } from "@/components/ui/text";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { theme } from "../../constants/theme";
import { MotionPressable } from "./motion";

type FilterChipLayout = {
  width: number;
  x: number;
};

const FILTER_CHIP_HEIGHT = theme.size.chipHeight;
/** 32 칩 + 위아래 6 → 누르는 곳 44. */
const FILTER_CHIP_HIT_SLOP = 6;
const CONTENT_PADDING_X = theme.layout.screenX;

/**
 * 고른 칩이 보이는 영역 밖에 있으면 보이게 할 스크롤 위치. 이미 다 보이면 null.
 * x 는 칩 줄(track) 기준이라 앞쪽 여백을 더해 계산한다.
 */
export function scrollOffsetToReveal(
  chip: FilterChipLayout,
  viewportWidth: number,
  currentOffset: number,
): number | null {
  const left = CONTENT_PADDING_X + chip.x;
  const right = left + chip.width;
  if (left - CONTENT_PADDING_X < currentOffset) {
    return Math.max(0, left - CONTENT_PADDING_X);
  }
  if (right + CONTENT_PADDING_X > currentOffset + viewportWidth) {
    return right + CONTENT_PADDING_X - viewportWidth;
  }
  return null;
}

export function FilterChips<T extends string>({
  items,
  active,
  onChange,
  style,
  testIDPrefix,
  wrap = false,
}: {
  items: readonly { key: T; label: string }[];
  active: T;
  onChange: (key: T) => void;
  style?: StyleProp<ViewStyle>;
  testIDPrefix?: string;
  /** 입력 화면용: 가로 스크롤 대신 여러 줄로 줄바꿈해 모든 선택지를 한눈에 보인다. 움직이는 표시 막대 없이 고른 칩만 칠한다. */
  wrap?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const [layouts, setLayouts] = useState<Partial<Record<T, FilterChipLayout>>>(
    {},
  );
  const indicatorX = useSharedValue(0);
  const indicatorWidth = useSharedValue(0);
  const didPlaceIndicator = useRef(false);
  const previousActive = useRef(active);
  const scrollRef = useRef<ScrollView>(null);
  const scrollOffset = useRef(0);
  const revealedActive = useRef<T | null>(null);
  const [viewportWidth, setViewportWidth] = useState(0);
  const ready =
    items.length > 0 && items.every((item) => layouts[item.key] !== undefined);

  useEffect(() => {
    const activeLayout = layouts[active];
    if (!ready || !activeLayout) return;

    const shouldAnimate =
      didPlaceIndicator.current &&
      previousActive.current !== active &&
      !reduceMotion;
    const duration = theme.motion.duration.base;

    indicatorX.value = shouldAnimate
      ? withTiming(activeLayout.x, { duration })
      : activeLayout.x;
    indicatorWidth.value = shouldAnimate
      ? withTiming(activeLayout.width, { duration })
      : activeLayout.width;
    didPlaceIndicator.current = true;
    previousActive.current = active;
  }, [active, indicatorWidth, indicatorX, layouts, ready, reduceMotion]);

  // 처음 열 때나 고른 칩이 바뀔 때, 그 칩이 화면 밖이면 보이도록 가로로 민다.
  // (예: 13주 과정 10주차가 기본 선택이면 칩 줄이 1주차 쪽에 머물러 안 보인다)
  useEffect(() => {
    const activeLayout = layouts[active];
    if (wrap || !ready || !activeLayout || viewportWidth <= 0) return;
    if (revealedActive.current === active) return;
    const isFirst = revealedActive.current === null;
    revealedActive.current = active;
    const offset = scrollOffsetToReveal(
      activeLayout,
      viewportWidth,
      scrollOffset.current,
    );
    if (offset == null) return;
    scrollOffset.current = offset;
    scrollRef.current?.scrollTo({
      x: offset,
      animated: !isFirst && !reduceMotion,
    });
  }, [active, layouts, ready, reduceMotion, viewportWidth, wrap]);

  const indicatorStyle = useAnimatedStyle(() => ({
    opacity: ready ? 1 : 0,
    width: indicatorWidth.value,
    transform: [{ translateX: indicatorX.value }],
  }));

  if (wrap) {
    return (
      <View
        style={[styles.content, styles.wrapTrack, style]}
        testID={testIDPrefix ? `${testIDPrefix}-track` : undefined}
      >
        {items.map((item) => {
          const selected = item.key === active;
          return (
            <MotionPressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              hitSlop={{
                top: FILTER_CHIP_HIT_SLOP,
                bottom: FILTER_CHIP_HIT_SLOP,
              }}
              key={item.key}
              onPress={() => {
                if (!selected) onChange(item.key);
              }}
              style={[
                styles.chip,
                styles.wrapChip,
                selected ? styles.chipSelected : null,
              ]}
              testID={testIDPrefix ? `${testIDPrefix}-${item.key}` : undefined}
            >
              <Text
                style={[
                  styles.text,
                  styles.wrapText,
                  selected ? styles.wrapTextSelected : null,
                ]}
              >
                {item.label}
              </Text>
            </MotionPressable>
          );
        })}
      </View>
    );
  }

  return (
    <ScrollView
      ref={scrollRef}
      contentContainerStyle={styles.content}
      horizontal
      onLayout={(event) => {
        const { width } = event.nativeEvent.layout;
        if (Number.isFinite(width) && width > 0) setViewportWidth(width);
      }}
      onScroll={(event) => {
        scrollOffset.current = event.nativeEvent.contentOffset.x;
      }}
      scrollEventThrottle={16}
      showsHorizontalScrollIndicator={false}
      style={style}
      testID={testIDPrefix ? `${testIDPrefix}-scroll` : undefined}
    >
      <View
        style={styles.track}
        testID={testIDPrefix ? `${testIDPrefix}-track` : undefined}
      >
        {ready
          ? items.map((item) => {
              const layout = layouts[item.key];
              return layout ? (
                <View
                  key={`surface-${item.key}`}
                  pointerEvents="none"
                  style={[
                    styles.surface,
                    { left: layout.x, width: layout.width },
                  ]}
                  testID={
                    testIDPrefix
                      ? `${testIDPrefix}-surface-${item.key}`
                      : undefined
                  }
                />
              ) : null;
            })
          : null}
        <Animated.View
          pointerEvents="none"
          testID={testIDPrefix ? `${testIDPrefix}-indicator` : undefined}
          style={[styles.indicator, indicatorStyle]}
        />
        {items.map((item) => {
          const selected = item.key === active;
          return (
            <MotionPressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              hitSlop={{
                top: FILTER_CHIP_HIT_SLOP,
                bottom: FILTER_CHIP_HIT_SLOP,
              }}
              key={item.key}
              onLayout={(event) => {
                const { width, x } = event.nativeEvent.layout;
                if (
                  !Number.isFinite(width) ||
                  width <= 0 ||
                  !Number.isFinite(x)
                ) {
                  return;
                }

                setLayouts((current) => {
                  const previous = current[item.key];
                  if (previous?.width === width && previous.x === x) {
                    return current;
                  }
                  return { ...current, [item.key]: { width, x } };
                });
              }}
              onPress={() => {
                if (!selected) onChange(item.key);
              }}
              style={[
                styles.chip,
                ready ? styles.chipReady : null,
                !ready && selected ? styles.chipSelected : null,
              ]}
              testID={testIDPrefix ? `${testIDPrefix}-${item.key}` : undefined}
            >
              <Text
                style={[styles.text, selected ? styles.textSelected : null]}
              >
                {item.label}
              </Text>
            </MotionPressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: CONTENT_PADDING_X,
  },
  track: {
    position: "relative",
    flexDirection: "row",
    alignSelf: "flex-start",
    gap: theme.spacing[2],
  },
  wrapTrack: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: theme.spacing[2],
  },
  surface: {
    position: "absolute",
    // 칩 높이가 글자 확대로 커져도 따라가도록 위아래로 묶는다.
    top: FILTER_CHIP_HIT_SLOP,
    bottom: FILTER_CHIP_HIT_SLOP,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.borderButton,
    backgroundColor: theme.colors.surface,
  },
  indicator: {
    position: "absolute",
    // 칩 높이가 글자 확대로 커져도 따라가도록 위아래로 묶는다.
    top: FILTER_CHIP_HIT_SLOP,
    bottom: FILTER_CHIP_HIT_SLOP,
    zIndex: 1,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primarySubtle,
  },
  chip: {
    minHeight: FILTER_CHIP_HEIGHT,
    marginVertical: FILTER_CHIP_HIT_SLOP,
    zIndex: 2,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.borderButton,
    backgroundColor: theme.colors.surface,
  },
  // 입력 화면 칩: 흰 카드 위 회색 칩(surface-subtle, 테두리 없음, 안쪽 16, 12/600).
  wrapChip: {
    paddingHorizontal: theme.spacing[4],
    borderColor: "transparent",
    backgroundColor: theme.colors.surfaceSubtle,
  },
  wrapText: {
    fontWeight: theme.fontWeight.semibold,
  },
  wrapTextSelected: {
    color: theme.colors.primaryStrong,
    fontWeight: theme.fontWeight.bold,
  },
  chipReady: {
    borderColor: "transparent",
    backgroundColor: "transparent",
  },
  chipSelected: {
    borderColor: theme.colors.primarySubtle,
    backgroundColor: theme.colors.primarySubtle,
  },
  text: {
    ...theme.typography.caption,
    color: theme.colors.textMuted,
  },
  textSelected: {
    color: theme.colors.primaryStrong,
    fontWeight: theme.fontWeight.semibold,
  },
});
