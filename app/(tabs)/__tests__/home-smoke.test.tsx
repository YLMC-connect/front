import {
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react-native";
import { useRouter } from "expo-router";
import { Linking } from "react-native";
import * as homeService from "../../../src/services/homeService";
import HomeScreen from "../index";
import { renderWithClient } from "../../../src/test/renderWithClient";

// 창 닫힘 막기(usePreventRemove)는 네비게이터가 있어야 돌아서 화면 테스트에선 비워 둔다.
import { mockTabServices } from "../../../src/test/mockTabServices";

jest.mock("expo-router/react-navigation", () => ({
  usePreventRemove: jest.fn(),
}));

describe("home smoke screens", () => {
  beforeEach(mockTabServices);

  it("renders the home screen", async () => {
    renderWithClient(<HomeScreen />);

    // 머리줄은 글자 대신 로고를 보여 주고, 읽어 주기로 앱 이름을 알린다.
    expect(screen.getByLabelText("열린문커넥트")).toBeTruthy();
    expect(screen.queryByText("홈")).toBeNull();
    expect(screen.getByLabelText(/내 정보/)).toBeTruthy();
    expect(screen.getByTestId("home-open-mypage")).toBeTruthy();
    expect(await screen.findByTestId("home-greeting")).toBeTruthy();
    expect(
      within(screen.getByTestId("home-greeting")).getAllByText("성도").length,
    ).toBeGreaterThanOrEqual(1);
    expect(await screen.findByTestId("home-daily-prayer")).toBeTruthy();
    expect(screen.getByTestId("home-dawn-prayer")).toBeTruthy();
    expect(screen.getByText("새벽기도 말씀요약")).toBeTruthy();
    expect(screen.getByText("11월 3일")).toBeTruthy();
    expect(screen.getByTestId("home-sunday-sermon")).toBeTruthy();
    expect(screen.getByTestId("home-sunday-sermon-thumbnail")).toBeTruthy();
    expect(screen.getByText("이번 주일 말씀")).toBeTruthy();
    expect(screen.getByText("11월 1일")).toBeTruthy();
    expect(screen.getByText("넘쳐 흐르는 위로(고후1:1~11)")).toBeTruthy();
    expect(screen.queryByText("내 활동 요약")).toBeNull();
  });

  it("opens mypage from the home profile action", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    renderWithClient(<HomeScreen />);

    await screen.findByTestId("home-daily-prayer");
    fireEvent.press(screen.getByTestId("home-open-mypage"));
    expect(push).toHaveBeenCalledWith("/mypage");
  });

  it("opens mypage when the home name or avatar is pressed", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    renderWithClient(<HomeScreen />);

    await screen.findByTestId("home-daily-prayer");
    fireEvent.press(
      within(screen.getByTestId("home-greeting")).getAllByText("성도")[0],
    );
    expect(push).toHaveBeenCalledWith("/mypage");
  });

  it("opens prayer routes and youtube sermon link from home cards", async () => {
    const push = jest.fn();
    const openURLSpy = jest
      .spyOn(Linking, "openURL")
      .mockResolvedValueOnce(true);
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    renderWithClient(<HomeScreen />);

    await screen.findByTestId("home-daily-prayer");
    fireEvent.press(screen.getByTestId("home-dawn-prayer"));
    expect(push).toHaveBeenCalledWith("/dawn?id=1");
    // 잘못 누름 대비: 먼저 묻고, 취소하면 열지 않는다
    fireEvent.press(screen.getByTestId("home-sunday-sermon"));
    expect(openURLSpy).not.toHaveBeenCalled();
    expect(screen.getByText("유튜브에서 말씀을 볼까요?")).toBeTruthy();
    fireEvent.press(screen.getByTestId("confirm-dialog-cancel"));
    expect(openURLSpy).not.toHaveBeenCalled();
    fireEvent.press(screen.getByTestId("home-sunday-sermon"));
    fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));
    expect(openURLSpy).toHaveBeenCalledWith(
      "https://www.youtube.com/watch?v=1t5SPGmJxsg",
    );
    openURLSpy.mockRestore();
  });

  it("먼저 온 카드부터 보이고, 늦는 카드 자리만 비워 둔다", async () => {
    jest
      .spyOn(homeService, "fetchSundaySermon")
      .mockReturnValue(new Promise(() => {}));
    renderWithClient(<HomeScreen />);

    expect(await screen.findByText("새벽기도 말씀요약")).toBeTruthy();
    expect(screen.getAllByTestId("home-card-loading")).toHaveLength(1);
  });

  it("설교만 실패하면 그 카드만 숨긴다", async () => {
    jest
      .spyOn(homeService, "fetchSundaySermon")
      .mockRejectedValue(new Error("서버 오류"));
    renderWithClient(<HomeScreen />);

    expect(await screen.findByText("새벽기도 말씀요약")).toBeTruthy();
    await waitFor(() =>
      expect(screen.queryByTestId("home-card-loading")).toBeNull(),
    );
    expect(screen.queryByText("이번 주일 말씀")).toBeNull();
    expect(screen.queryByText("다시 시도")).toBeNull();
  });
});
