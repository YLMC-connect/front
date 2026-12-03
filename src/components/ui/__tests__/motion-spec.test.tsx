import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
import * as Reanimated from "react-native-reanimated";
import { theme } from "../../../constants/theme";
import { BottomSheet, ConfirmDialog, RadioSheet } from "../dialog";
import { Toast } from "../feedback";
import { stackAnimationOptions } from "../../../hooks/useStackAnimation";
import {
  FadeInList,
  MotionFadeIn,
  motionEasing,
  motionExitDuration,
} from "../motion";
import { UnderlineTabs } from "../underline-tabs";

describe("motion.md 규격", () => {
  it("곡선 토큰을 motion.md 값으로 둔다", () => {
    expect(theme.motion.easing).toEqual({
      fast: [0, 0, 0.58, 1],
      standard: [0.2, 0, 0, 1],
      exit: [0.4, 0, 1, 1],
    });
    expect(motionEasing.fast).toBeTruthy();
    expect(motionEasing.standard).toBeTruthy();
    expect(motionEasing.exit).toBeTruthy();
  });

  it("퇴장 시간은 등장의 60%", () => {
    expect(theme.motion.exitRatio).toBe(0.6);
    expect(motionExitDuration(theme.motion.duration.base)).toBe(120);
    expect(motionExitDuration(theme.motion.duration.slow)).toBe(180);
  });

  it("오류 문구는 아래에서 떠오른다", () => {
    render(
      <MotionFadeIn testID="fade">
        <Text>오류</Text>
      </MotionFadeIn>,
    );
    const style = StyleSheet.flatten(screen.getByTestId("fade").props.style);
    expect(style.transform).toEqual([{ translateY: expect.any(Number) }]);
  });

  it("토스트는 아래에서 올라오는 이동만 쓴다", () => {
    // jest 의 reanimated mock 은 interpolate 값을 계산하지 않아 16px 값은 토큰 테스트로 본다.
    expect(theme.motion.distance.lg).toBe(16);
    render(<Toast message="저장했어요" />);
    const style = StyleSheet.flatten(
      screen.getByTestId("motion-toast").props.style,
    );
    expect(style.transform).toHaveLength(1);
    expect(style.transform[0]).toHaveProperty("translateY");
  });

  it("다이얼로그 패널은 이동 없이 4% 작은 크기에서 커진다", () => {
    render(
      <ConfirmDialog
        visible
        title="삭제할까요?"
        onCancel={jest.fn()}
        onConfirm={jest.fn()}
      />,
    );
    const style = StyleSheet.flatten(
      screen.getByTestId("confirm-dialog-panel").props.style,
    );
    expect(style.transform).toHaveLength(1);
    expect(style.transform[0]).toHaveProperty("scale");
  });

  it("시트 패널은 투명도 없이 올라오고, 높이를 재기 전에는 숨긴다", () => {
    render(
      <BottomSheet visible title="고르기" onClose={jest.fn()}>
        <Text>내용</Text>
      </BottomSheet>,
    );
    const style = StyleSheet.flatten(
      screen.getByTestId("bottom-sheet-panel").props.style,
    );
    expect(style.opacity).toBe(0);
    expect(style.transform).toHaveLength(1);
    expect(style.transform[0]).toHaveProperty("translateY");
  });

  it("밑줄은 하나로 그려지고 고른 탭 위치에 놓인다", () => {
    const items = [
      { key: "posts", label: "게시글" },
      { key: "comments", label: "댓글" },
    ] as const;
    render(
      <UnderlineTabs
        items={items}
        active="posts"
        onChange={jest.fn()}
        testIDPrefix="tabs"
      />,
    );
    fireEvent(screen.getByTestId("tabs-track"), "layout", {
      nativeEvent: { layout: { height: 44, width: 236, x: 0, y: 0 } },
    });
    // (236 - 18*2) / 2 = 100 → 밑줄 너비 100 - 16*2 = 68, 시작 18 + 16 = 34
    expect(
      StyleSheet.flatten(screen.getByTestId("tabs-indicator").props.style),
    ).toMatchObject({
      opacity: 1,
      width: 68,
      transform: [{ translateX: 34 }],
    });

    screen.rerender(
      <UnderlineTabs
        items={items}
        active="comments"
        onChange={jest.fn()}
        testIDPrefix="tabs"
      />,
    );
    expect(screen.getAllByTestId("tabs-indicator")).toHaveLength(1);
  });

  it("border 변형은 따로 밑줄 막대를 그리지 않는다", () => {
    render(
      <UnderlineTabs
        items={[{ key: "a", label: "가" }]}
        active="a"
        variant="border"
        testIDPrefix="border"
      />,
    );
    expect(screen.queryByTestId("border-indicator")).toBeNull();
  });
});

describe("목록 첫 등장 — 한 번에 흐려졌다 나타남", () => {
  it("목록 전체를 한 덩어리로 투명도만 바꾸고 이동은 없다", () => {
    render(
      <FadeInList testID="list">
        <Text>하나</Text>
        <Text>둘</Text>
      </FadeInList>,
    );
    const style = StyleSheet.flatten(screen.getByTestId("list").props.style);
    expect(style).toHaveProperty("opacity");
    expect(style).not.toHaveProperty("transform");
    expect(screen.getByText("하나")).toBeTruthy();
    expect(screen.getByText("둘")).toBeTruthy();
  });

  it("처음 붙을 때만 움직이고, 항목이 늘어나도(더 불러오기·새로고침) 다시 시작하지 않는다", () => {
    const timing = jest.spyOn(Reanimated, "withTiming");
    const view = render(
      <FadeInList testID="list">
        <Text>하나</Text>
      </FadeInList>,
    );
    const first = timing.mock.calls.length;
    expect(first).toBeGreaterThan(0);
    expect(timing.mock.calls[first - 1]?.[1]).toMatchObject({
      duration: theme.motion.duration.base,
    });

    view.rerender(
      <FadeInList testID="list">
        <Text>하나</Text>
        <Text>둘</Text>
      </FadeInList>,
    );
    expect(timing.mock.calls.length).toBe(first);
    timing.mockRestore();
  });

  it("동작 줄이기면 바로 보인다", () => {
    const reanimated = Reanimated as { useReducedMotion: () => boolean };
    const original = reanimated.useReducedMotion;
    reanimated.useReducedMotion = () => true;
    try {
      render(
        <FadeInList testID="list">
          <Text>하나</Text>
        </FadeInList>,
      );
      expect(
        StyleSheet.flatten(screen.getByTestId("list").props.style).opacity,
      ).toBe(1);
    } finally {
      reanimated.useReducedMotion = original;
    }
  });
});

describe("확인 다이얼로그 — 버튼 세로", () => {
  it("주 버튼이 위, 바탕 없는 취소 글자 버튼(44)이 아래에 쌓인다", () => {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    render(
      <ConfirmDialog
        visible
        title="저장할까요?"
        message="바꾼 내용을 저장해요."
        confirmText="저장"
        onCancel={onCancel}
        onConfirm={onConfirm}
      />,
    );
    const panel = StyleSheet.flatten(
      screen.getByTestId("confirm-dialog-panel").props.style,
    );
    expect(panel.maxWidth).toBe(320);
    expect(screen.queryByTestId("confirm-dialog-warning")).toBeNull();

    const confirm = screen.getByTestId("confirm-dialog-confirm");
    const cancel = screen.getByTestId("confirm-dialog-cancel");
    expect(
      StyleSheet.flatten(
        screen.getByTestId("confirm-dialog-actions").props.style,
      ).flexDirection,
    ).not.toBe("row");
    expect(StyleSheet.flatten(confirm.props.style)).toMatchObject({
      minHeight: theme.size.buttonHeight,
      backgroundColor: theme.colors.primary,
    });
    const cancelStyle = StyleSheet.flatten(cancel.props.style);
    expect(cancelStyle).toMatchObject({
      minHeight: theme.size.buttonHeightSm,
    });
    expect(cancelStyle).not.toHaveProperty("backgroundColor");

    expect(
      StyleSheet.flatten(screen.getByText("저장할까요?").props.style),
    ).toMatchObject({ fontSize: theme.typography.heading.fontSize });
    expect(
      StyleSheet.flatten(screen.getByText("바꾼 내용을 저장해요.").props.style),
    ).toMatchObject({
      fontSize: theme.typography.body.fontSize,
      color: theme.colors.text,
    });

    fireEvent.press(cancel);
    fireEvent.press(confirm);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("위험 동작이면 제목 위 경고 원 아이콘과 빨강 주 버튼을 쓴다", () => {
    render(
      <ConfirmDialog
        visible
        danger
        title="삭제할까요?"
        confirmText="삭제"
        onCancel={jest.fn()}
        onConfirm={jest.fn()}
      />,
    );
    expect(
      StyleSheet.flatten(
        screen.getByTestId("confirm-dialog-warning").props.style,
      ),
    ).toMatchObject({
      width: 48,
      height: 48,
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.dangerSubtle,
    });
    expect(
      StyleSheet.flatten(
        screen.getByTestId("confirm-dialog-confirm").props.style,
      ),
    ).toMatchObject({ backgroundColor: theme.colors.dangerBold });
  });
});

describe("바텀시트 열고 닫기", () => {
  function lastTimingDuration(timing: jest.SpyInstance) {
    return timing.mock.calls.map((call) => call[1]?.duration);
  }

  it("낮은 시트는 200ms, 높은 시트는 300ms 로 열리고 배경은 200ms", () => {
    const timing = jest.spyOn(Reanimated, "withTiming");
    render(
      <BottomSheet visible title="고르기" onClose={jest.fn()}>
        <Text>내용</Text>
      </BottomSheet>,
    );
    fireEvent(screen.getByTestId("bottom-sheet-panel"), "layout", {
      nativeEvent: { layout: { height: 180, width: 390, x: 0, y: 0 } },
    });
    expect(lastTimingDuration(timing)).toEqual(
      expect.arrayContaining([theme.motion.duration.base]),
    );
    expect(lastTimingDuration(timing)).not.toContain(
      theme.motion.duration.slow,
    );

    timing.mockClear();
    fireEvent(screen.getByTestId("bottom-sheet-panel"), "layout", {
      nativeEvent: { layout: { height: 420, width: 390, x: 0, y: 0 } },
    });
    // jest mock 은 shared value 를 매번 새로 만들어 배경도 다시 불릴 수 있어, 패널 300ms 만 본다.
    expect(lastTimingDuration(timing)).toContain(theme.motion.duration.slow);
    timing.mockRestore();
  });

  it("닫힘은 180ms exit 곡선", () => {
    const timing = jest.spyOn(Reanimated, "withTiming");
    const view = render(
      <BottomSheet visible title="고르기" onClose={jest.fn()}>
        <Text>내용</Text>
      </BottomSheet>,
    );
    fireEvent(screen.getByTestId("bottom-sheet-panel"), "layout", {
      nativeEvent: { layout: { height: 180, width: 390, x: 0, y: 0 } },
    });
    timing.mockClear();
    view.rerender(
      <BottomSheet visible={false} title="고르기" onClose={jest.fn()}>
        <Text>내용</Text>
      </BottomSheet>,
    );
    expect(lastTimingDuration(timing)).toEqual([180, 180]);
    timing.mockRestore();
  });

  it("동작 줄이기면 이동 없이 패널·배경 투명도만 120ms", () => {
    const reanimated = Reanimated as { useReducedMotion: () => boolean };
    const original = reanimated.useReducedMotion;
    reanimated.useReducedMotion = () => true;
    const timing = jest.spyOn(Reanimated, "withTiming");
    try {
      render(
        <BottomSheet visible title="고르기" onClose={jest.fn()}>
          <Text>내용</Text>
        </BottomSheet>,
      );
      fireEvent(screen.getByTestId("bottom-sheet-panel"), "layout", {
        nativeEvent: { layout: { height: 420, width: 390, x: 0, y: 0 } },
      });
      expect(lastTimingDuration(timing)).toEqual([
        theme.motion.duration.fast,
        theme.motion.duration.fast,
      ]);
      const style = StyleSheet.flatten(
        screen.getByTestId("bottom-sheet-panel").props.style,
      );
      expect(style.transform).toEqual([{ translateY: 0 }]);
    } finally {
      timing.mockRestore();
      reanimated.useReducedMotion = original;
    }
  });
});

describe("스택 화면 넘어감", () => {
  it("옆으로 밀기 300ms, 동작 줄이기면 fade 200ms", () => {
    expect(stackAnimationOptions(false)).toEqual({
      animation: "slide_from_right",
      animationDuration: 300,
    });
    expect(stackAnimationOptions(true)).toEqual({
      animation: "fade",
      animationDuration: 200,
    });
  });
});

describe("바텀시트 나란히 버튼", () => {
  it.each([false, true])(
    "취소와 확인은 아래 끝이 맞게 둘 다 52 (위험=%s)",
    (danger) => {
      render(
        <RadioSheet
          visible
          danger={danger}
          title="상태 변경"
          options={[{ value: "a", label: "가" }]}
          value="a"
          onClose={jest.fn()}
          onConfirm={jest.fn()}
        />,
      );
      for (const id of ["radio-sheet-cancel", "radio-sheet-confirm"]) {
        expect(
          StyleSheet.flatten(screen.getByTestId(id).props.style),
        ).toMatchObject({ minHeight: theme.size.buttonHeight });
      }
    },
  );
});
