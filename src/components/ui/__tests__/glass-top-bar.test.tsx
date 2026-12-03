import { act, render, renderHook, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { Platform, StyleSheet, Text } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { theme } from "../../../constants/theme";
import {
  GlassTopBar,
  useGlassTopBarInset,
  useGlassTopBarScroll,
} from "../glass-top-bar";
import {
  HEADER_BOTTOM_FADE_HEIGHT,
  SCREEN_HEADER_VERTICAL_PADDING,
} from "../screen-header";

const TOP_INSET = 47;
const wrapper = ({ children }: { children: ReactNode }) => (
  <SafeAreaProvider
    initialMetrics={{
      frame: { x: 0, y: 0, width: 390, height: 844 },
      insets: { top: TOP_INSET, left: 0, right: 0, bottom: 34 },
    }}
  >
    {children}
  </SafeAreaProvider>
);

const scrollEvent = (y: number) =>
  ({ nativeEvent: { contentOffset: { x: 0, y } } }) as never;

function Bar({ progress }: { progress: number }) {
  const fadeProgress = useSharedValue(progress);
  return (
    <GlassTopBar title="일정" back fadeProgress={fadeProgress} testID="bar">
      <Text>진행 막대</Text>
    </GlassTopBar>
  );
}

describe("GlassTopBar", () => {
  it("floats the title bar with a glass backdrop and a scroll-driven fade", () => {
    render(<Bar progress={0.5} />, { wrapper });

    expect(screen.getByText("일정")).toBeTruthy();
    expect(screen.getByLabelText("뒤로")).toBeTruthy();
    expect(screen.getByTestId("bar-glass-blur")).toBeTruthy();
    expect(screen.getByText("진행 막대")).toBeTruthy();
    expect(
      StyleSheet.flatten(screen.getByTestId("bar").props.style),
    ).toMatchObject({
      position: "absolute",
      top: 0,
      paddingTop: TOP_INSET + SCREEN_HEADER_VERTICAL_PADDING,
    });
    expect(
      StyleSheet.flatten(screen.getByTestId("bar-fade").props.style),
    ).toMatchObject({ opacity: 0.5, height: HEADER_BOTTOM_FADE_HEIGHT });
  });

  it("puts children inside the glass below the title bar and reports the total height", () => {
    const onLayout = jest.fn();
    function WithAccessory() {
      const fadeProgress = useSharedValue(0);
      return (
        <GlassTopBar
          title="회원가입"
          fadeProgress={fadeProgress}
          onLayout={onLayout}
          testID="signup-bar"
        >
          <Text testID="accessory">1 / 3단계</Text>
        </GlassTopBar>
      );
    }
    render(<WithAccessory />, { wrapper });

    const bar = screen.getByTestId("signup-bar");
    // 유리 배경과 같은 겉 상자 안, 제목 다음 · 그라데이션 앞에 놓인다.
    expect(bar.findByProps({ testID: "accessory" })).toBeTruthy();
    const kids = bar.children.filter((child) => typeof child !== "string");
    const indexOf = (id: string) =>
      kids.findIndex(
        (child) =>
          child.props.testID === id ||
          child.findAll((node) => node.props.testID === id).length > 0,
      );
    expect(indexOf("accessory")).toBeGreaterThan(
      indexOf("signup-bar-glass-blur"),
    );
    expect(indexOf("accessory")).toBeLessThan(indexOf("signup-bar-fade"));
    expect(screen.getByText("1 / 3단계")).toBeTruthy();
    expect(bar.props.onLayout).toBe(onLayout);
  });

  it("skips the safe area in bottom-sheet modals", () => {
    function ModalBar() {
      const fadeProgress = useSharedValue(0);
      return (
        <GlassTopBar
          title="나눔 등록"
          close
          safeArea={false}
          fadeProgress={fadeProgress}
          testID="modal-bar"
        />
      );
    }
    render(<ModalBar />, { wrapper });

    expect(
      StyleSheet.flatten(screen.getByTestId("modal-bar").props.style),
    ).toMatchObject({ paddingTop: SCREEN_HEADER_VERTICAL_PADDING });
  });
});

describe("useGlassTopBarInset", () => {
  it("covers safe area + 20 + top bar height", () => {
    const { result } = renderHook(() => useGlassTopBarInset(), { wrapper });
    expect(result.current).toBe(
      TOP_INSET + SCREEN_HEADER_VERTICAL_PADDING + theme.size.topbarHeight,
    );
  });

  it("leaves out the safe area when asked", () => {
    const { result } = renderHook(() => useGlassTopBarInset(false), {
      wrapper,
    });
    expect(result.current).toBe(
      SCREEN_HEADER_VERTICAL_PADDING + theme.size.topbarHeight,
    );
  });
});

describe("useGlassTopBarScroll", () => {
  const barInset =
    TOP_INSET + SCREEN_HEADER_VERTICAL_PADDING + theme.size.topbarHeight;
  const originalOS = Platform.OS;
  afterEach(() => {
    Platform.OS = originalOS;
  });

  it("pads content below the bar and fades in over the first 24px of scroll", () => {
    const { result } = renderHook(
      () => useGlassTopBarScroll({ contentPaddingTop: 8 }),
      { wrapper },
    );

    expect(result.current.barInset).toBe(barInset);
    expect(result.current.contentStyle).toEqual({ paddingTop: barInset + 8 });
    expect(result.current.scrollProps).toMatchObject({
      scrollEventThrottle: 16,
      scrollIndicatorInsets: { top: barInset },
    });
    expect(result.current.scrollProps).not.toHaveProperty("contentInset");

    act(() => result.current.scrollProps.onScroll(scrollEvent(12)));
    expect(result.current.fadeProgress.value).toBe(12 / 24);
    act(() => result.current.scrollProps.onScroll(scrollEvent(200)));
    expect(result.current.fadeProgress.value).toBe(1);
    act(() => result.current.scrollProps.onScroll(scrollEvent(-40)));
    expect(result.current.fadeProgress.value).toBe(0);
  });

  it("uses contentInset on iOS when refreshable so the spinner shows below the bar", () => {
    Platform.OS = "ios";
    const { result } = renderHook(
      () => useGlassTopBarScroll({ contentPaddingTop: 8, refreshable: true }),
      { wrapper },
    );

    expect(result.current.contentStyle).toEqual({ paddingTop: 8 });
    expect(result.current.scrollProps).toMatchObject({
      contentInset: { top: barInset },
      contentOffset: { x: 0, y: -barInset },
    });
    expect(result.current.progressViewOffset).toBe(barInset);

    // contentInset 이면 맨 위가 -barInset 이다.
    act(() => result.current.scrollProps.onScroll(scrollEvent(-barInset + 12)));
    expect(result.current.fadeProgress.value).toBe(12 / 24);
  });

  it("keeps plain padding on Android and offsets the spinner instead", () => {
    Platform.OS = "android";
    const { result } = renderHook(
      () => useGlassTopBarScroll({ refreshable: true }),
      { wrapper },
    );

    expect(result.current.contentStyle).toEqual({ paddingTop: barInset });
    expect(result.current.scrollProps).not.toHaveProperty("contentInset");
    expect(result.current.progressViewOffset).toBe(barInset);
  });

  it("keeps the scroll area below the bar when floating is off", () => {
    Platform.OS = "ios";
    const { result } = renderHook(
      () =>
        useGlassTopBarScroll({
          contentPaddingTop: 8,
          refreshable: true,
          floating: false,
        }),
      { wrapper },
    );

    expect(result.current.belowBarStyle).toEqual({ marginTop: barInset });
    expect(result.current.contentStyle).toEqual({ paddingTop: 8 });
    expect(result.current.scrollProps).not.toHaveProperty("contentInset");
    expect(result.current.scrollProps).not.toHaveProperty(
      "scrollIndicatorInsets",
    );
    expect(result.current.progressViewOffset).toBe(0);
  });

  it("grows the inset to the measured bar height when something is attached below it", () => {
    const { result } = renderHook(() => useGlassTopBarScroll(), { wrapper });

    act(() =>
      result.current.onBarLayout({
        nativeEvent: {
          layout: { x: 0, y: 0, width: 390, height: barInset + 48 },
        },
      } as never),
    );

    expect(result.current.barInset).toBe(barInset + 48);
    expect(result.current.contentStyle).toEqual({ paddingTop: barInset + 48 });
  });
});
