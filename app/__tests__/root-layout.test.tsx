import { fireEvent, render, screen } from "@testing-library/react-native";
import { AuthRouteNavigator } from "../../src/components/auth/AuthRouteNavigator";
import { useAuthStore } from "../../src/store/authStore";
import type { Member } from "../../src/types/common";
import { logout, restoreAuthSession } from "../../src/services/authService";

jest.mock("../../src/services/authService", () => ({
  restoreAuthSession: jest.fn().mockResolvedValue(null),
  logout: jest.fn().mockResolvedValue(undefined),
}));

const TEST_USER: Member = {
  id: "member-001",
  name: "김은혜",
  role: "USER",
};

describe("root auth route guard", () => {
  beforeEach(() => {
    jest.mocked(restoreAuthSession).mockClear();
    // 앞 테스트의 회원(승인 상태)이 남지 않게 비운다.
    useAuthStore.getState().setAnonymous();
    useAuthStore.getState().setRestoring();
  });

  it("keeps protected routes unmounted while restoring the session", () => {
    render(<AuthRouteNavigator />);

    expect(screen.getByTestId("auth-restoring")).toBeTruthy();
    expect(screen.queryByTestId("route-(auth)")).toBeNull();
    expect(screen.queryByTestId("route-(tabs)")).toBeNull();
  });

  it("allows only auth routes for anonymous state", () => {
    useAuthStore.getState().setAnonymous();

    render(<AuthRouteNavigator />);

    expect(screen.getByTestId("route-(auth)")).toBeTruthy();
    expect(screen.queryByTestId("route-(tabs)")).toBeNull();
    expect(screen.queryByTestId("route-modal/market-new")).toBeNull();
  });

  it("shows a retry screen instead of login when the server is unreachable", () => {
    useAuthStore.getState().setUnavailable();

    render(<AuthRouteNavigator />);

    expect(screen.getByTestId("auth-unavailable")).toBeTruthy();
    expect(screen.getByText("다시 시도")).toBeTruthy();
    expect(screen.queryByTestId("route-(auth)")).toBeNull();
    expect(screen.queryByTestId("route-(tabs)")).toBeNull();
  });

  it("retries the session restore from the unreachable screen", () => {
    useAuthStore.getState().setUnavailable();

    render(<AuthRouteNavigator />);
    fireEvent.press(screen.getByText("다시 시도"));

    expect(restoreAuthSession).toHaveBeenCalledTimes(1);
  });

  it("lets the user leave the unreachable screen by signing in again", () => {
    useAuthStore.getState().setUnavailable();

    render(<AuthRouteNavigator />);
    fireEvent.press(screen.getByText("다시 로그인"));

    expect(logout).toHaveBeenCalledTimes(1);
  });

  it.each(["pending", "rejected"] as const)(
    "승인 상태가 %s 이면 안내 화면만 연다",
    (approval) => {
      useAuthStore.getState().setAuthenticated({ ...TEST_USER, approval });
      // 토큰 재발급 응답에는 승인 상태가 없어도 계속 막는다.
      useAuthStore.getState().setAuthenticated(TEST_USER);

      render(<AuthRouteNavigator />);

      expect(screen.getByTestId("route-pending-approval")).toBeTruthy();
      expect(screen.queryByTestId("route-(tabs)")).toBeNull();
      expect(screen.queryByTestId("route-mypage")).toBeNull();
      expect(screen.queryByTestId("route-(auth)")).toBeNull();
    },
  );

  it("allows app and modal routes only after authentication", () => {
    useAuthStore.getState().setAuthenticated(TEST_USER);

    render(<AuthRouteNavigator />);

    expect(screen.queryByTestId("route-(auth)")).toBeNull();
    expect(screen.getByTestId("route-(tabs)")).toBeTruthy();
    expect(screen.getByTestId("route-prayer")).toBeTruthy();
    expect(screen.getByTestId("route-life-study")).toBeTruthy();
    expect(screen.getByTestId("route-modal/market-new")).toBeTruthy();
    expect(screen.getByTestId("route-modal/group-new")).toBeTruthy();
    expect(screen.getByTestId("route-modal/prayer-new")).toBeTruthy();
  });
});
