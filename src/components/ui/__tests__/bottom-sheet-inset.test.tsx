import { render, screen, within } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { Platform, StyleSheet, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { BottomSheet, RadioSheet } from "../dialog";

const NAV_BAR = 48;
const wrapper = ({ children }: { children: ReactNode }) => (
  <SafeAreaProvider
    initialMetrics={{
      frame: { x: 0, y: 0, width: 360, height: 780 },
      insets: { top: 24, left: 0, right: 0, bottom: NAV_BAR },
    }}
  >
    {children}
  </SafeAreaProvider>
);

describe("바텀시트 하단 시스템 바 여백", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ["android", 36, NAV_BAR],
    ["android", 35, NAV_BAR],
    // Android 14 이하의 Modal 은 시스템 바 위에서 끝난다.
    ["android", 34, 0],
    ["ios", "26.0", 0],
  ] as const)("%s %s 에서는 %s 만큼 더한다", (os, version, expected) => {
    jest.replaceProperty(Platform, "OS", os);
    jest.spyOn(Platform, "Version", "get").mockReturnValue(version as never);
    render(
      <BottomSheet visible title="더보기" onClose={jest.fn()}>
        <Text>신고하기</Text>
      </BottomSheet>,
      { wrapper },
    );
    expect(
      StyleSheet.flatten(screen.getByTestId("bottom-sheet-panel").props.style)
        .paddingBottom,
    ).toBe(expected);
  });

  it("고르기 시트는 내용만 스크롤하고 버튼은 스크롤 밖에 둔다", () => {
    render(
      <RadioSheet
        visible
        title="신고하기"
        options={[{ value: "SPAM", label: "광고·도배" }]}
        value=""
        onClose={jest.fn()}
        onConfirm={jest.fn()}
      />,
      { wrapper },
    );
    const scroll = within(screen.getByTestId("bottom-sheet-scroll"));
    expect(scroll.getByText("광고·도배")).toBeTruthy();
    expect(scroll.queryByTestId("radio-sheet-confirm")).toBeNull();
    expect(screen.getByTestId("radio-sheet-confirm")).toBeTruthy();
  });
});
