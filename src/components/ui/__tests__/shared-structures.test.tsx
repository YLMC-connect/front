import { fireEvent, render, screen } from "@testing-library/react-native";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { createRef } from "react";
import { Keyboard, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { theme } from "../../../constants/theme";
import { Screen } from "../../layout/Screen";
import { StickyHeaderScreen } from "../../layout/StickyHeaderScreen";
import { TabBlurTargetContext } from "../../layout/TabBlurTargetContext";
import { GlassBackdrop } from "../glass-backdrop";
import {
  DetailAction,
  DetailMiniAction,
  DetailBadge,
  FloatingActionButton,
  ModalFormSection,
  ScreenHeader,
  SectionHeader,
  SectionDivider,
  TopBar,
  UnderlineTabs,
} from "../index";

describe("shared maintenance UI", () => {
  it("uses the same safe-area plus 20px top spacing on shared screens", () => {
    render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 430, height: 932 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <Screen scroll={false} padded={false} testID="detail-screen">
          <Text>상세 화면</Text>
        </Screen>
      </SafeAreaProvider>,
    );

    expect(
      StyleSheet.flatten(screen.getByTestId("detail-screen").props.style),
    ).toMatchObject({ paddingTop: 20 });
  });

  it("supports a distinct white glass tint for the bottom tab capsule", () => {
    render(
      <GlassBackdrop
        testID="bottom-glass"
        tintColor={theme.colors.onPrimary}
        tintOpacity={0.56}
      />,
    );

    expect(screen.getByTestId("bottom-glass-blur").props).toMatchObject({
      blurMethod: "dimezisBlurViewSdk31Plus",
      intensity: 48,
    });
    expect(
      StyleSheet.flatten(screen.getByTestId("bottom-glass-tint").props.style),
    ).toMatchObject({
      backgroundColor: theme.colors.surface,
      opacity: 0.56,
    });
  });

  it("keeps detail action press behavior in the shared component", () => {
    const onPress = jest.fn();
    render(
      <DetailAction
        icon="edit"
        label="수정"
        testID="detail-action"
        onPress={onPress}
      />,
    );

    fireEvent.press(screen.getByTestId("detail-action"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("draws DetailMiniAction as the shared text button (blue 15 + ›, 44 tall)", () => {
    const onPress = jest.fn();
    render(
      <>
        <DetailMiniAction
          icon="edit"
          label="수정"
          testID="mini-edit"
          onPress={onPress}
        />
        <DetailMiniAction
          icon="delete-outline"
          label="삭제"
          danger
          testID="mini-delete"
          onPress={onPress}
        />
      </>,
    );

    expect(
      StyleSheet.flatten(screen.getByTestId("mini-edit").props.style),
    ).toMatchObject({ minHeight: theme.layout.touchTarget });
    expect(
      StyleSheet.flatten(screen.getByText("수정").props.style),
    ).toMatchObject({
      fontSize: theme.typography.label.fontSize,
      color: theme.colors.primaryStrong,
    });
    expect(screen.getByTestId("mini-edit-chevron")).toBeTruthy();
    expect(
      StyleSheet.flatten(screen.getByText("삭제").props.style),
    ).toMatchObject({ color: theme.colors.dangerText });
    expect(screen.queryByTestId("mini-delete-chevron")).toBeNull();

    fireEvent.press(screen.getByTestId("mini-edit"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("uses the floating action label as visible text and its accessible name", () => {
    const onPress = jest.fn();
    render(<FloatingActionButton label="기도제목 작성" onPress={onPress} />);

    expect(
      StyleSheet.flatten(screen.getByLabelText("기도제목 작성").props.style),
    ).toMatchObject({
      minWidth: theme.size.fabHeight,
      height: theme.size.fabHeight,
      paddingLeft: 12,
      paddingRight: 16,
      gap: 8,
    });
    expect(
      StyleSheet.flatten(screen.getByText("기도제목 작성").props.style),
    ).toMatchObject({ fontSize: 13 });
    expect(screen.getByText("기도제목 작성")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("기도제목 작성"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("changes underline tabs only when a different tab is selected", () => {
    const onChange = jest.fn();
    render(
      <UnderlineTabs
        items={[
          { key: "posts", label: "게시글" },
          { key: "comments", label: "댓글" },
        ]}
        active="posts"
        onChange={onChange}
      />,
    );

    fireEvent.press(screen.getByText("게시글"));
    fireEvent.press(screen.getByText("댓글"));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("comments");
  });

  it("renders shared modal form and detail badge variants", () => {
    render(
      <>
        <ModalFormSection label="제목" required hint="1/30">
          <DetailBadge bordered tone="warn">
            확인 필요
          </DetailBadge>
        </ModalFormSection>
        <SectionDivider />
      </>,
    );

    expect(screen.getByText("제목 *")).toBeTruthy();
    expect(screen.getByText("1/30")).toBeTruthy();
    expect(screen.getByText("확인 필요")).toBeTruthy();
  });

  it("keeps root headers and back navigation on shared geometry", () => {
    const onBack = jest.fn();
    render(
      <>
        <ScreenHeader
          title="나눔"
          subtitle="이웃과 물건을 나눠요"
          testID="root-header"
        />
        <TopBar title="나눔 상세" back onBack={onBack} testID="detail-header" />
      </>,
    );

    expect(
      StyleSheet.flatten(screen.getByTestId("root-header").props.style),
    ).toMatchObject({
      height: 75,
      paddingHorizontal: theme.layout.screenX,
      // 제목 줄(32)을 상세 상단바(44) 가운데에 맞춘다: (44 - 32) / 2 = 6.
      paddingTop: 6,
      paddingBottom: 20,
      justifyContent: "flex-start",
    });
    expect(
      StyleSheet.flatten(screen.getByTestId("detail-header").props.style),
    ).toMatchObject({
      height: theme.size.topbarHeight,
      paddingHorizontal: theme.layout.screenX,
    });
    expect(
      StyleSheet.flatten(screen.getByTestId("detail-header-title").props.style),
    ).toMatchObject({
      position: "absolute",
      left: theme.layout.screenX + 68,
      right: theme.layout.screenX + 68,
      alignItems: "center",
    });
    expect(screen.getByText("뒤로")).toBeTruthy();
    expect(
      StyleSheet.flatten(screen.getByLabelText("뒤로").props.style),
    ).toMatchObject({
      minHeight: theme.layout.touchTarget,
      justifyContent: "flex-start",
    });

    fireEvent.press(screen.getByLabelText("뒤로"));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("renders compact screen header with reduced height and vertical padding", () => {
    render(
      <ScreenHeader title="열린문커넥트" compact testID="compact-header" />,
    );

    expect(
      StyleSheet.flatten(screen.getByTestId("compact-header").props.style),
    ).toMatchObject({
      height: 46,
      paddingHorizontal: theme.layout.screenX,
      // 위 여백은 넓은 머리글·상세 상단바와 제목 자리가 같은 6, 아래는 8.
      paddingTop: 6,
      paddingBottom: 8,
      justifyContent: "flex-start",
    });
  });

  it("navigates back to returnUrl when returnUrl parameter is provided", () => {
    const mockReplace = jest.fn();
    jest.mocked(useRouter).mockReturnValue({
      back: jest.fn(),
      push: jest.fn(),
      replace: mockReplace,
      setParams: jest.fn(),
    } as unknown as ReturnType<typeof useRouter>);
    jest.mocked(useLocalSearchParams).mockReturnValue({ returnUrl: "/mypage" });

    render(<TopBar title="내 기도제목" back />);
    fireEvent.press(screen.getByLabelText("뒤로"));

    expect(mockReplace).toHaveBeenCalledWith("/mypage");
  });

  it("navigates back to returnUrl prop when provided directly", () => {
    const mockReplace = jest.fn();
    jest.mocked(useRouter).mockReturnValue({
      back: jest.fn(),
      push: jest.fn(),
      replace: mockReplace,
      setParams: jest.fn(),
    } as unknown as ReturnType<typeof useRouter>);
    jest.mocked(useLocalSearchParams).mockReturnValue({});

    render(<TopBar title="내 기도제목" back returnUrl="/custom-return" />);
    fireEvent.press(screen.getByLabelText("뒤로"));

    expect(mockReplace).toHaveBeenCalledWith("/custom-return");
  });

  it("calls router.back when back is pressed without onBack or returnUrl", () => {
    const mockBack = jest.fn();
    jest.mocked(useRouter).mockReturnValue({
      back: mockBack,
      push: jest.fn(),
      replace: jest.fn(),
      setParams: jest.fn(),
    } as unknown as ReturnType<typeof useRouter>);
    jest.mocked(useLocalSearchParams).mockReturnValue({});

    render(<TopBar title="내 기도제목" back />);
    fireEvent.press(screen.getByLabelText("뒤로"));

    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("renders section view-all actions with a chevron and shared touch size", () => {
    const onViewAll = jest.fn();
    render(
      <SectionHeader
        title="내 기도제목"
        onViewAll={onViewAll}
        testID="request-section"
      />,
    );

    expect(screen.getByText("전체보기")).toBeTruthy();
    expect(screen.getByTestId("request-section-view-all-icon")).toBeTruthy();
    expect(
      StyleSheet.flatten(
        screen.getByTestId("request-section-view-all").props.style,
      ),
    ).toMatchObject({
      minHeight: theme.layout.touchTarget,
      flexDirection: "row",
    });

    fireEvent.press(screen.getByLabelText("내 기도제목 전체보기"));
    expect(onViewAll).toHaveBeenCalledTimes(1);
  });

  it("covers the safe-area padding with the shared sticky glass header", () => {
    const sharedBlurTarget = createRef<View>();

    render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 430, height: 932 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <TabBlurTargetContext.Provider value={sharedBlurTarget}>
          <StickyHeaderScreen testID="sticky-screen" title="나눔">
            <Text>스크롤 콘텐츠</Text>
          </StickyHeaderScreen>
        </TabBlurTargetContext.Provider>
      </SafeAreaProvider>,
    );

    const headerStyle = StyleSheet.flatten(
      screen.getByTestId("screen-header").props.style,
    );
    expect(headerStyle).toMatchObject({
      position: "absolute",
      top: 0,
      height: 75,
      paddingTop: 6,
      paddingBottom: 20,
      justifyContent: "flex-start",
      zIndex: 20,
    });
    expect(headerStyle).not.toHaveProperty("borderBottomWidth");
    // 유리 면만 둔다. 머리글 아래 가장자리 그라데이션은 없다.
    expect(screen.queryByTestId("sticky-screen-header-fade")).toBeNull();
    const headerBlurProps = screen.getByTestId("screen-header-blur").props;
    expect(headerBlurProps.blurTarget).toBe(sharedBlurTarget);
    expect(headerBlurProps).toMatchObject({
      blurMethod: "dimezisBlurViewSdk31Plus",
      intensity: 48,
      tint: "light",
    });
    expect(
      StyleSheet.flatten(
        screen.getByTestId("sticky-screen-scroll").props.contentContainerStyle,
      ),
    ).toMatchObject({ paddingTop: 75 });
    expect(
      StyleSheet.flatten(screen.getByTestId("screen-header-tint").props.style),
    ).toMatchObject({
      backgroundColor: theme.colors.bg,
      opacity: 0.72,
    });
  });

  it("uses the same glass treatment and scroll-direction visibility for sticky controls", () => {
    const sharedBlurTarget = createRef<View>();

    render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 430, height: 932 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <TabBlurTargetContext.Provider value={sharedBlurTarget}>
          <StickyHeaderScreen
            stickyControls={<Text>세그먼트와 필터</Text>}
            stickyControlsHeight={60}
            testID="sticky-controls-screen"
            title="동행"
          >
            <Text>스크롤 콘텐츠</Text>
          </StickyHeaderScreen>
        </TabBlurTargetContext.Provider>
      </SafeAreaProvider>,
    );

    expect(
      StyleSheet.flatten(
        screen.getByTestId("sticky-controls-screen-scroll").props
          .contentContainerStyle,
      ),
    ).toMatchObject({ paddingTop: 135 });
    // 고정 컨트롤 아래에도 그라데이션을 두지 않는다.
    expect(
      screen.queryByTestId("sticky-controls-screen-sticky-controls-fade"),
    ).toBeNull();
    // 머리글과 컨트롤은 유리 한 장(머리글 75 + 컨트롤 60)으로 덮는다. 머리글은 따로 그리지 않는다.
    expect(screen.queryByTestId("screen-header-blur")).toBeNull();
    expect(
      StyleSheet.flatten(
        screen.getByTestId("sticky-controls-screen-sticky-controls-backdrop")
          .props.style,
      ),
    ).toMatchObject({ top: 0, height: 135 });
    const stickyBlurProps = screen.getByTestId(
      "sticky-controls-screen-sticky-controls-glass-blur",
    ).props;
    expect(stickyBlurProps.blurTarget).toBe(sharedBlurTarget);
    expect(stickyBlurProps).toMatchObject({
      intensity: 48,
      tint: "light",
    });
    expect(
      StyleSheet.flatten(
        screen.getByTestId("sticky-controls-screen-sticky-controls-glass-tint")
          .props.style,
      ),
    ).toMatchObject({
      backgroundColor: theme.colors.bg,
      opacity: 0.72,
    });

    fireEvent.scroll(screen.getByTestId("sticky-controls-screen-scroll"), {
      nativeEvent: { contentOffset: { y: 13 } },
    });
    expect(
      screen.getByTestId("sticky-controls-screen-sticky-controls", {
        includeHiddenElements: true,
      }).props.pointerEvents,
    ).toBe("none");

    fireEvent.scroll(screen.getByTestId("sticky-controls-screen-scroll"), {
      nativeEvent: { contentOffset: { y: 9 } },
    });
    expect(
      screen.getByTestId("sticky-controls-screen-sticky-controls").props
        .pointerEvents,
    ).toBe("auto");
  });

  it("hides sticky controls only after scrolling past the inset (past-inset mode)", () => {
    render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 430, height: 932 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <StickyHeaderScreen
          stickyControls={<Text>필터</Text>}
          stickyControlsHeight={116}
          stickyControlsHideMode="past-inset"
          testID="past-inset-screen"
          title="나눔"
        >
          <Text>리스트</Text>
        </StickyHeaderScreen>
      </SafeAreaProvider>,
    );

    // Still within the sticky inset — keep visible (unlike direction mode).
    fireEvent.scroll(screen.getByTestId("past-inset-screen-scroll"), {
      nativeEvent: { contentOffset: { y: 40 } },
    });
    expect(
      screen.getByTestId("past-inset-screen-sticky-controls").props
        .pointerEvents,
    ).toBe("auto");

    fireEvent.scroll(screen.getByTestId("past-inset-screen-scroll"), {
      nativeEvent: { contentOffset: { y: 116 } },
    });
    expect(
      screen.getByTestId("past-inset-screen-sticky-controls", {
        includeHiddenElements: true,
      }).props.pointerEvents,
    ).toBe("none");

    fireEvent.scroll(screen.getByTestId("past-inset-screen-scroll"), {
      nativeEvent: { contentOffset: { y: 20 } },
    });
    expect(
      screen.getByTestId("past-inset-screen-sticky-controls").props
        .pointerEvents,
    ).toBe("auto");
  });

  it("keeps sticky controls visible when an intentional action pins them", () => {
    render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 430, height: 932 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <StickyHeaderScreen
          stickyControls={<Text>검색</Text>}
          stickyControlsAlwaysVisible
          stickyControlsHeight={56}
          testID="pinned-controls-screen"
          title="나눔"
        >
          <Text>스크롤 콘텐츠</Text>
        </StickyHeaderScreen>
      </SafeAreaProvider>,
    );

    fireEvent.scroll(screen.getByTestId("pinned-controls-screen-scroll"), {
      nativeEvent: { contentOffset: { y: 13 } },
    });

    expect(
      screen.getByTestId("pinned-controls-screen-sticky-controls").props
        .pointerEvents,
    ).toBe("auto");
  });

  it("renders overlay above screen header with zIndex 25 and pointerEvents box-none", () => {
    render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 430, height: 932 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <StickyHeaderScreen
          overlay={<Text testID="custom-overlay">오버레이</Text>}
          testID="overlay-screen"
          title="기도"
        >
          <Text>스크롤 콘텐츠</Text>
        </StickyHeaderScreen>
      </SafeAreaProvider>,
    );

    const overlayLayer = screen.getByTestId("overlay-screen-overlay");
    expect(overlayLayer.props.pointerEvents).toBe("box-none");
    const overlayStyle = StyleSheet.flatten(overlayLayer.props.style);
    expect(overlayStyle).toMatchObject({
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: 25,
    });
    expect(screen.getByTestId("custom-overlay")).toBeTruthy();
  });

  it("resets scroll position to 0 and resets controls on navigation focus in StickyHeaderScreen", () => {
    const listeners: Record<string, () => void> = {};
    const mockAddListener = jest.fn((event: string, cb: () => void) => {
      listeners[event] = cb;
      return () => {
        delete listeners[event];
      };
    });
    jest.mocked(useNavigation).mockReturnValue({
      addListener: mockAddListener,
      isFocused: () => true,
    } as any);

    const scrollRef = {
      current: {
        scrollTo: jest.fn(),
      },
    };

    render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 430, height: 932 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <StickyHeaderScreen
          scrollRef={scrollRef as any}
          testID="focus-reset-screen"
          title="홈"
          resetScrollOnFocus
        >
          <Text>본문</Text>
        </StickyHeaderScreen>
      </SafeAreaProvider>,
    );

    expect(mockAddListener).toHaveBeenCalledWith("focus", expect.any(Function));
    listeners.focus?.();
    expect(scrollRef.current.scrollTo).toHaveBeenCalledWith({
      y: 0,
      animated: false,
    });
  });

  it("dismisses keyboard on touch in StickyHeaderScreen and Screen", () => {
    const dismissSpy = jest.spyOn(Keyboard, "dismiss");

    render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 430, height: 932 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <StickyHeaderScreen testID="touch-dismiss-screen" title="홈">
          <Text testID="touch-target">터치 영역</Text>
        </StickyHeaderScreen>
      </SafeAreaProvider>,
    );

    fireEvent.press(screen.getByTestId("touch-target"));
    expect(dismissSpy).toHaveBeenCalled();
  });
});
