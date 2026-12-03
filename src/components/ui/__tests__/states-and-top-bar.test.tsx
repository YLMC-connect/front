import { onlineManager } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";
import { StyleSheet, Text } from "react-native";
import * as Reanimated from "react-native-reanimated";
import { theme } from "../../../constants/theme";
import { ApiError } from "../../../lib/apiClient";
import { useFontSizeStore } from "../../../store/fontSizeStore";
import { Empty, ErrorState } from "../feedback";
import { TopBar } from "../navigation";
import { ListSkeleton } from "../skeleton";

const layout = (width: number) => ({
  nativeEvent: { layout: { x: 0, y: 0, width, height: 44 } },
});

describe("Empty / ErrorState sizes", () => {
  afterEach(() => {
    act(() => onlineManager.setOnline(true));
  });

  it("draws the section empty as a gray one-line box with a text action", () => {
    const onAction = jest.fn();
    render(
      <Empty
        size="section"
        title="다가오는 일정이 없어요"
        description="보이지 않는 설명"
        actionLabel="일정 보기"
        onAction={onAction}
        testID="section-empty"
      />,
    );

    expect(
      StyleSheet.flatten(screen.getByTestId("section-empty").props.style),
    ).toMatchObject({
      backgroundColor: theme.colors.surfaceSubtle,
      borderRadius: theme.radius.sm,
      padding: theme.spacing["4"],
      flexDirection: "row",
    });
    expect(screen.getByText("다가오는 일정이 없어요")).toBeTruthy();
    expect(screen.queryByText("보이지 않는 설명")).toBeNull();

    fireEvent.press(screen.getByRole("button", { name: "일정 보기" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("draws the full empty with a heading, body description and 48 action", () => {
    const onAction = jest.fn();
    render(
      <Empty
        title="참여 중인 소모임이 없어요"
        description="관심 있는 소모임에 참여해 보세요"
        actionLabel="소모임 둘러보기"
        onAction={onAction}
        testID="full-empty"
      />,
    );

    expect(
      StyleSheet.flatten(
        screen.getByText("참여 중인 소모임이 없어요").props.style,
      ),
    ).toMatchObject({ fontSize: theme.typography.heading.fontSize });
    expect(
      StyleSheet.flatten(
        screen.getByText("관심 있는 소모임에 참여해 보세요").props.style,
      ),
    ).toMatchObject({ fontSize: theme.typography.body.fontSize });

    fireEvent.press(screen.getByTestId("full-empty-action"));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("titles a plain failure 불러오지 못했어요 with a primary retry", () => {
    const onRetry = jest.fn();
    render(
      <ErrorState
        message="홈 정보를 불러오지 못했어요."
        onRetry={onRetry}
        error={new ApiError({ code: "SERVER", message: "x", status: 500 })}
        testID="home-error"
      />,
    );

    expect(screen.getByText("불러오지 못했어요")).toBeTruthy();
    expect(screen.getByText("홈 정보를 불러오지 못했어요.")).toBeTruthy();
    fireEvent.press(screen.getByTestId("home-error-retry"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("names a network failure 인터넷 연결이 끊겼어요", () => {
    render(
      <ErrorState
        error={new ApiError({ code: "NETWORK_ERROR", message: "x", status: 0 })}
      />,
    );

    expect(screen.getByText("인터넷 연결이 끊겼어요")).toBeTruthy();
    expect(screen.queryByText("불러오지 못했어요")).toBeNull();
  });

  it("names the failure 인터넷 연결이 끊겼어요 while the device is offline", () => {
    act(() => onlineManager.setOnline(false));
    render(<ErrorState size="section" onRetry={jest.fn()} testID="s-error" />);

    expect(screen.getByText("인터넷 연결이 끊겼어요")).toBeTruthy();
    expect(screen.getByRole("button", { name: "다시 시도" })).toBeTruthy();
  });
});

describe("ListSkeleton", () => {
  // 자리 상자는 낭독에서 숨겨 두므로 숨은 요소까지 찾는다.
  const HIDDEN = { includeHiddenElements: true };
  const reanimated = Reanimated as { useReducedMotion: () => boolean };
  const original = reanimated.useReducedMotion;
  afterEach(() => {
    reanimated.useReducedMotion = original;
  });

  it("matches the ListRow shape: 88 thumbnail, 16 vertical padding", () => {
    render(<ListSkeleton rows={2} />);

    expect(screen.getAllByTestId("list-skeleton-row")).toHaveLength(2);
    expect(
      StyleSheet.flatten(
        screen.getAllByTestId("list-skeleton-row")[0].props.style,
      ),
    ).toMatchObject({
      paddingVertical: theme.spacing["4"],
      paddingHorizontal: theme.layout.screenX,
    });
    expect(
      StyleSheet.flatten(
        screen.getAllByTestId("list-skeleton-thumb", HIDDEN)[0].props.style,
      ),
    ).toMatchObject({
      width: theme.layout.listThumb,
      height: theme.layout.listThumb,
    });
  });

  it("sweeps a shimmer band, and stops it when motion is reduced", () => {
    const { unmount } = render(<ListSkeleton rows={1} />);
    expect(
      screen.getByTestId("list-skeleton-thumb-shimmer", HIDDEN),
    ).toBeTruthy();
    unmount();

    reanimated.useReducedMotion = () => true;
    render(<ListSkeleton rows={1} />);
    expect(
      screen.queryByTestId("list-skeleton-thumb-shimmer", HIDDEN),
    ).toBeNull();
  });

  it("runs one shimmer clock for the whole list so every bar sweeps together", () => {
    const withRepeat = jest.spyOn(Reanimated, "withRepeat");
    render(<ListSkeleton rows={3} />);
    for (const thumb of screen.getAllByTestId("list-skeleton-thumb", HIDDEN)) {
      fireEvent(thumb, "layout", layout(88));
    }

    // 상자 12개(행 3 × 썸네일·막대 4)여도 반복 애니메이션은 묶음 시계 하나뿐.
    expect(withRepeat).toHaveBeenCalledTimes(1);
    withRepeat.mockRestore();
  });
});

describe("TopBar back", () => {
  beforeEach(() => {
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });
  afterEach(() => {
    act(() => {
      useFontSizeStore.setState({ level: "normal" });
    });
  });

  it("shows 뒤로 at label 15 semibold in the text color with a 44×68 target", () => {
    render(<TopBar title="나눔 상세" back />);

    expect(
      StyleSheet.flatten(screen.getByText("뒤로").props.style),
    ).toMatchObject({
      fontSize: theme.typography.label.fontSize,
      color: theme.colors.text,
    });
    expect(
      StyleSheet.flatten(screen.getByLabelText("뒤로").props.style),
    ).toMatchObject({ minHeight: 44, minWidth: 68 });
  });

  it("insets the title by the wider of the two sides", () => {
    render(
      <TopBar
        title="아주 긴 제목이 들어가는 상세 화면"
        back
        right={<Text>수정 삭제</Text>}
        testID="bar"
      />,
    );

    fireEvent(screen.getByLabelText("뒤로"), "layout", layout(72));
    fireEvent(screen.getByTestId("bar-right"), "layout", layout(120));

    expect(
      StyleSheet.flatten(screen.getByTestId("bar-title").props.style),
    ).toMatchObject({
      left: theme.layout.screenX + 120,
      right: theme.layout.screenX + 120,
    });
  });

  it("grows the bar height with the font size setting", () => {
    act(() => {
      useFontSizeStore.setState({ level: "xlarge" });
    });
    render(<TopBar title="나눔 상세" back testID="bar" />);

    expect(
      StyleSheet.flatten(screen.getByTestId("bar").props.style),
    ).toMatchObject({ height: Math.round(theme.size.topbarHeight * 1.3) });
  });
});
