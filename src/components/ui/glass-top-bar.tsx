import { LinearGradient } from "expo-linear-gradient";
import {
  useCallback,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react";
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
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
 * 상단바 위 여백. 안쪽 화면은 상태 표시줄 바로 아래에 붙여(나눔 상세 사진 위 상단바와 같다)
 * 머리글이 본문을 덜 차지하게 한다. 상태 표시줄이 없는 바텀 모달(`safeArea=false`)은 20 을 둔다.
 */
export function glassTopBarTopPadding(safeAreaTop: number, safeArea = true) {
  return safeArea ? safeAreaTop : SCREEN_HEADER_VERTICAL_PADDING;
}

/**
 * 반투명 유리 상단바 높이(위 여백 + 상단바). 본문 스크롤 위 여백에 더한다.
 * `Screen` 은 `applyTopInset={false}` 로 두고, 본문이 이 높이만큼 아래에서 시작하게 한다.
 */
export function useGlassTopBarInset(safeArea = true) {
  const insets = useSafeAreaInsets();
  const scaleHeight = useScaleHeightForFont();
  return (
    glassTopBarTopPadding(insets.top, safeArea) +
    scaleHeight(theme.size.topbarHeight)
  );
}

/**
 * 반투명 유리 상단바 아래로 지나가는 스크롤 본문에 필요한 값을 한 번에 만든다.
 *
 * 쓰는 법 (모든 안쪽 화면이 같은 모양):
 * ```tsx
 * const blurTarget = useRef<View | null>(null); // BlurTargetView ref 는 화면이 직접 만든다
 * const glass = useGlassTopBarScroll({ contentPaddingTop: theme.spacing["4"], refreshable: true });
 * <BlurTargetView ref={blurTarget} style={{ flex: 1 }}>
 *   <ScrollView
 *     {...glass.scrollProps}
 *     contentContainerStyle={[styles.body, glass.contentStyle]}
 *     refreshControl={<RefreshControl progressViewOffset={glass.progressViewOffset} ... />}
 *   />
 * </BlurTargetView>
 * <GlassTopBar title="..." blurTarget={blurTarget} fadeProgress={glass.fadeProgress} />
 * ```
 * - `contentPaddingTop`: 상단바 바로 아래 본문 첫 여백(예전 본문 paddingTop). `contentStyle` 이 이 값을 덮어쓰므로 본문 스타일 뒤에 둔다.
 * - 당겨서 새로고침이 있으면 `refreshable`. 상단바가 본문 위에 떠 있어 기본 스피너가 그 뒤에 숨기 때문에,
 *   iOS 는 위 여백을 `contentInset` 으로 주고(스피너가 상단바 바로 아래에서 내려옴), Android 는 `progressViewOffset` 으로 내린다.
 *   새로고침이 없으면 평범한 paddingTop 이라 `scrollTo({ y: 0 })` 같은 위치 계산이 그대로다.
 * - 스크롤 밖에 그리는 로딩·오류·빈 화면은 `belowBarStyle` 로 상단바 아래에서 시작한다.
 * - `floating: false`: 스크롤 안에 위에 붙는 머리(stickyHeaderIndices)가 있어 본문이 상단바 뒤로 지나갈 수 없는 화면.
 *   스크롤 영역 자체를 `belowBarStyle` 로 상단바 아래에 두고, 아래 가장자리 그라데이션만 스크롤을 따른다.
 * - 상단바 아래에 탭·진행 막대 같은 고정 요소를 붙이면(`GlassTopBar` children) `onLayout={glass.onBarLayout}` 을 넘긴다.
 *   잰 높이만큼 `barInset` 이 늘어 본문이 그 아래에서 시작한다.
 */
export function useGlassTopBarScroll({
  contentPaddingTop = 0,
  refreshable = false,
  floating = true,
  safeArea = true,
}: {
  contentPaddingTop?: number;
  refreshable?: boolean;
  floating?: boolean;
  /** 등록 바텀 모달처럼 위 안전 영역을 비우지 않는 곳은 false. `GlassTopBar` 에도 같은 값을 준다. */
  safeArea?: boolean;
} = {}) {
  const baseInset = useGlassTopBarInset(safeArea);
  // children 을 붙인 상단바의 실제 높이. 재기 전이거나 children 이 없으면 기본 높이를 쓴다.
  const [measuredHeight, setMeasuredHeight] = useState(0);
  const barInset = Math.max(baseInset, measuredHeight);
  const onBarLayout = useCallback((event: LayoutChangeEvent) => {
    setMeasuredHeight(Math.round(event.nativeEvent.layout.height));
  }, []);
  const fadeProgress = useSharedValue(0);
  const useInset = floating && refreshable && Platform.OS === "ios";
  const insetTop = useInset ? barInset : 0;

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      // contentInset 을 쓰면 맨 위가 -barInset 이라 그만큼 더해 0 부터 센다.
      const y = event.nativeEvent.contentOffset.y + insetTop;
      fadeProgress.set(Math.min(Math.max(y, 0) / HEADER_BOTTOM_FADE_HEIGHT, 1));
    },
    [fadeProgress, insetTop],
  );

  return {
    fadeProgress,
    /** 상단바가 덮는 높이(안전 영역 + 20 + 상단바, 붙인 요소가 있으면 그 높이까지). */
    barInset,
    /** 상단바에 children 을 붙였을 때 `GlassTopBar` 의 onLayout 에 넘긴다. */
    onBarLayout,
    /** 스크롤 밖 내용(로딩·오류·빈 화면)이나 floating=false 스크롤 영역을 상단바 아래에서 시작하게 한다. */
    belowBarStyle: { marginTop: barInset },
    /** 스크롤 본문 contentContainerStyle 맨 뒤에 둔다. */
    contentStyle: {
      paddingTop: (floating && !useInset ? barInset : 0) + contentPaddingTop,
    },
    /** RefreshControl 에 넘긴다(Android 스피너 위치). */
    progressViewOffset: floating ? barInset : 0,
    /** ScrollView·FlatList 에 펼쳐 넘긴다. */
    scrollProps: {
      onScroll,
      scrollEventThrottle: 16,
      ...(floating ? { scrollIndicatorInsets: { top: barInset } } : null),
      ...(useInset
        ? {
            contentInset: { top: barInset },
            contentOffset: { x: 0, y: -barInset },
          }
        : null),
    },
  };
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
  children,
  onLayout,
  safeArea = true,
  ...topBarProps
}: Omit<ComponentProps<typeof TopBar>, "bottomFade" | "overPhoto"> & {
  blurTarget?: RefObject<View | null>;
  fadeProgress: SharedValue<number>;
  /** 상단바 아래에 함께 붙여 둘 얇은 요소(단계 진행 막대 등). 높이는 `onLayout` 으로 재서 본문 여백에 더한다. */
  children?: ReactNode;
  onLayout?: (event: LayoutChangeEvent) => void;
  /** false 면 위 안전 영역 없이 20 만 비운다(등록 바텀 모달). */
  safeArea?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const fadeStyle = useAnimatedStyle(() => ({
    opacity: fadeProgress.value,
  }));

  return (
    <View
      style={[
        styles.wrap,
        {
          paddingTop: glassTopBarTopPadding(insets.top, safeArea),
        },
      ]}
      testID={testID}
      onLayout={onLayout}
    >
      <GlassBackdrop blurTarget={blurTarget} testID={`${testID}-glass`} />
      <TopBar {...topBarProps} bottomFade={false} />
      {children}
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
