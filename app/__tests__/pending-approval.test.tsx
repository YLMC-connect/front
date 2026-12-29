import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { useRouter } from "expo-router";
import PendingApprovalScreen from "../pending-approval";
import * as authService from "../../src/services/authService";
import { useAuthStore } from "../../src/store/authStore";
import { renderWithClient } from "../../src/test/renderWithClient";
import type { Member } from "../../src/types/common";

const member = (approval: Member["approval"]): Member => ({
  id: "member-001",
  name: "김은혜",
  role: "USER",
  approval,
});

describe("승인대기 화면", () => {
  afterEach(() => jest.restoreAllMocks());

  it("승인 여부를 다시 확인하고, 아직이면 알려 준다", async () => {
    useAuthStore.getState().setAuthenticated(member("pending"));
    const check = jest
      .spyOn(authService, "getCurrentMember")
      .mockResolvedValue(member("pending"));
    renderWithClient(<PendingApprovalScreen />);

    expect(screen.getByText("가입 신청을 받았어요")).toBeTruthy();
    fireEvent.press(screen.getByTestId("pending-approval-check"));
    expect(await screen.findByText(/아직 확인하고 있어요/)).toBeTruthy();
    expect(check).toHaveBeenCalledTimes(1);

    check.mockRejectedValue(new Error("offline"));
    fireEvent.press(screen.getByTestId("pending-approval-check"));
    expect(await screen.findByText(/지금은 확인하지 못했어요/)).toBeTruthy();
  });

  it("거절된 회원에게는 문의하라고 알리고, 로그아웃과 탈퇴를 할 수 있다", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    useAuthStore.getState().setAuthenticated(member("rejected"));
    const logout = jest
      .spyOn(authService, "logout")
      .mockResolvedValue(undefined);
    renderWithClient(<PendingApprovalScreen />);

    expect(screen.getByText("가입이 승인되지 않았어요")).toBeTruthy();
    jest
      .spyOn(authService, "getCurrentMember")
      .mockResolvedValue(member("rejected"));
    fireEvent.press(screen.getByTestId("pending-approval-check"));
    expect(await screen.findByText(/아직 승인되지 않았어요/)).toBeTruthy();
    fireEvent.press(screen.getByTestId("pending-approval-withdraw"));
    expect(push).toHaveBeenCalledWith("/pending-approval/withdraw");

    fireEvent.press(screen.getByTestId("pending-approval-logout"));
    fireEvent.press(screen.getAllByText("로그아웃").at(-1)!);
    await waitFor(() => expect(logout).toHaveBeenCalledTimes(1));
  });
});
