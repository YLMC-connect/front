import { act, fireEvent, screen } from "@testing-library/react-native";
import { useRouter } from "expo-router";
import { Alert } from "react-native";
import EditProfileScreen from "../edit";
import PasswordChangeScreen from "../password";
import { renderWithClient } from "../../../src/test/renderWithClient";
import * as authService from "../../../src/services/authService";

// 닫기 확인(usePreventRemove)은 네비게이터가 있어야 돌아서, 받은 값만 붙잡아 둔다.
const mockPreventRemove: { enabled: boolean } = { enabled: false };
jest.mock("expo-router/react-navigation", () => ({
  usePreventRemove: (enabled: boolean) => {
    mockPreventRemove.enabled = enabled;
  },
}));

describe("mypage form screens", () => {
  let back: jest.Mock;

  beforeEach(() => {
    back = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ back, push: jest.fn() } as never);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("asks before closing password change with typed input", () => {
    renderWithClient(<PasswordChangeScreen />);

    // 마이페이지 스택에 밀려 들어오는 화면이라 왼쪽 위는 ‹ 뒤로다.
    fireEvent.press(screen.getByLabelText("뒤로"));
    expect(back).toHaveBeenCalledTimes(1);
    expect(mockPreventRemove.enabled).toBe(false);

    fireEvent.changeText(screen.getByTestId("password-current"), "old1234a");
    expect(mockPreventRemove.enabled).toBe(true);
    fireEvent.press(screen.getByLabelText("뒤로"));
    expect(screen.getByText("작성 중인 내용이 사라져요")).toBeTruthy();
    expect(back).toHaveBeenCalledTimes(1);

    fireEvent.press(screen.getByText("계속 쓰기"));
    expect(screen.queryByText("작성 중인 내용이 사라져요")).toBeNull();
  });

  it("shows a toast after changing the password and then closes", async () => {
    jest.useFakeTimers();
    jest.spyOn(authService, "changePassword").mockResolvedValue(undefined);
    renderWithClient(<PasswordChangeScreen />);

    fireEvent.changeText(screen.getByTestId("password-current"), "old1234a");
    fireEvent.changeText(screen.getByTestId("password-new"), "new1234a");
    fireEvent.changeText(screen.getByTestId("password-confirm"), "new1234a");
    await act(async () => {
      fireEvent.press(screen.getByTestId("password-change-submit"));
    });

    expect(await screen.findByText("비밀번호를 바꿨어요")).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(1200);
    });
    expect(back).toHaveBeenCalledTimes(1);
  });

  it("tells to wait when closing while the password is being saved", async () => {
    jest
      .spyOn(authService, "changePassword")
      .mockReturnValue(new Promise(() => {}));
    renderWithClient(<PasswordChangeScreen />);
    fireEvent.changeText(screen.getByTestId("password-current"), "old1234a");
    fireEvent.changeText(screen.getByTestId("password-new"), "new1234a");
    fireEvent.changeText(screen.getByTestId("password-confirm"), "new1234a");
    await act(async () => {
      fireEvent.press(screen.getByTestId("password-change-submit"));
    });

    fireEvent.press(screen.getByLabelText("뒤로"));
    expect(
      await screen.findByText(
        "저장하고 있어요. 끝날 때까지 잠시만 기다려주세요.",
      ),
    ).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });

  it("titles a failed password change alert with the action", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    jest.spyOn(authService, "changePassword").mockRejectedValue(new Error(""));
    renderWithClient(<PasswordChangeScreen />);

    fireEvent.changeText(screen.getByTestId("password-current"), "old1234a");
    fireEvent.changeText(screen.getByTestId("password-new"), "new1234a");
    fireEvent.changeText(screen.getByTestId("password-confirm"), "new1234a");
    await act(async () => {
      fireEvent.press(screen.getByTestId("password-change-submit"));
    });

    expect(alert).toHaveBeenCalledWith(
      "비밀번호 변경 실패",
      "비밀번호를 바꾸지 못했어요. 다시 시도해주세요.",
    );
  });

  it("points to the phone field when the number is incomplete", () => {
    renderWithClient(<EditProfileScreen />);

    fireEvent.changeText(
      screen.getByPlaceholderText("010-XXXX-XXXX"),
      "0101234",
    );
    fireEvent.press(screen.getByText("저장하기"));
    expect(
      screen.getByText("010으로 시작하는 연락처를 끝까지 입력해주세요."),
    ).toBeTruthy();
    expect(screen.queryByText("프로필을 저장했어요")).toBeNull();
  });

  it("asks before closing profile edit with a changed phone", () => {
    renderWithClient(<EditProfileScreen />);

    fireEvent.changeText(
      screen.getByPlaceholderText("010-XXXX-XXXX"),
      "01012345678",
    );
    fireEvent.press(screen.getByLabelText("뒤로"));
    expect(screen.getByText("작성 중인 내용이 사라져요")).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });
});
