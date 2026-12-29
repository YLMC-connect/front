import { fireEvent, screen } from "@testing-library/react-native";
import { useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import MoreScreen from "../more";
import { renderWithClient } from "../../../src/test/renderWithClient";
import * as fontScale from "../../../src/lib/fontScale";
import { useAuthStore } from "../../../src/store/authStore";

describe("더보기 화면", () => {
  afterEach(() => jest.restoreAllMocks());

  it("이름을 누르면 내 정보, 아이콘을 누르면 각 화면을 연다", () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    useAuthStore
      .getState()
      .setAuthenticated({ id: "member-001", name: "홍길동", role: "USER" });
    renderWithClient(<MoreScreen />);

    fireEvent.press(screen.getByLabelText("홍길동, 내 정보"));
    expect(push).toHaveBeenLastCalledWith("/mypage");

    const targets = [
      ["기도", "/prayer"],
      ["삶공부", "/life-study"],
      ["활동 내역", "/mypage/activity"],
      ["자주 묻는 질문", "/mypage/faq"],
    ];
    for (const [label, href] of targets) {
      fireEvent.press(screen.getByLabelText(label));
      expect(push).toHaveBeenLastCalledWith(href);
    }
    // 홈에서 바로 열리는 화면은 여기에 다시 두지 않는다.
    expect(screen.queryByLabelText("새벽기도")).toBeNull();
    expect(screen.queryByLabelText("캘린더")).toBeNull();
  });

  it.each([
    [1, "25%"],
    [2, "50%"],
  ])("글씨 배율 %s 이면 한 칸 폭은 %s", (scale, width) => {
    jest.spyOn(fontScale, "useEffectiveFontScale").mockReturnValue(scale);
    renderWithClient(<MoreScreen />);
    expect(
      StyleSheet.flatten(screen.getByTestId("more-cell-prayer").props.style)
        .width,
    ).toBe(width);
  });
});
