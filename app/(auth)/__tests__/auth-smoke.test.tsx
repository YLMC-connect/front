import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { Platform, StyleSheet } from "react-native";
import MyPageScreen from "../../mypage";
import LoginScreenRoute from "../login";
import SignupScreenRoute from "../signup";
import { renderWithClient } from "../../../src/test/renderWithClient";
import { theme } from "../../../src/constants/theme";
import { useAuthStore } from "../../../src/store/authStore";
import { ApiError } from "../../../src/lib/apiClient";
import { authAdapter } from "../../../src/services/authAdapter";
import * as authService from "../../../src/services/authService";
import * as siteContentService from "../../../src/services/siteContentService";
import type { Member } from "../../../src/types/common";

const TEST_USER: Member = {
  id: "member-001",
  name: "김은혜",
  role: "USER",
  department: "소망목장",
  phone: "010-2345-6789",
};

jest.mock("../../../src/services/authService", () => {
  const actual = jest.requireActual("../../../src/services/authService");
  return {
    ...actual,
    checkMemberAvailability: jest.fn(actual.checkMemberAvailability),
  };
});

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn().mockResolvedValue(null),
  setItemAsync: jest.fn().mockResolvedValue(undefined),
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
}));

// 닫기 확인(usePreventRemove)은 네비게이터가 있어야 돌아서 비워 둔다.
jest.mock("expo-router/react-navigation", () => ({
  usePreventRemove: jest.fn(),
}));

describe("auth smoke screens", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.getState().setAnonymous();
    jest
      .spyOn(authAdapter, "checkAvailability")
      .mockImplementation(async ({ searchType, searchValue }) => {
        const normalized = searchValue.trim().toLowerCase();
        const taken =
          (searchType === "id" && normalized === "admin") ||
          (searchType === "phone" && normalized === "010-2345-6789") ||
          (searchType === "email" && normalized === "admin@ylmc.local");
        return { available: !taken };
      });
    jest.spyOn(authAdapter, "login").mockImplementation(async (input) => {
      if (
        input.id.trim().toLowerCase() === "admin" &&
        input.password === "admin"
      ) {
        return {
          accessToken: "mock-access-token",
          refreshToken: "mock-refresh-token",
          member: TEST_USER,
        };
      }
      throw new ApiError({
        code: "INVALID_CREDENTIALS",
        message: "아이디 또는 비밀번호가 올바르지 않습니다.",
        status: 401,
      });
    });
    jest.spyOn(authAdapter, "signup").mockImplementation(async (input) => ({
      accessToken: "mock-access-token",
      refreshToken: "mock-refresh-token",
      member: {
        id: `member-${input.id.trim().toLowerCase()}`,
        name: input.userName.trim(),
        role: "USER",
        phone: input.phone.trim(),
      },
    }));
    jest
      .spyOn(siteContentService, "getActiveSitePolicy")
      .mockImplementation(async (type) => ({
        id: type,
        policyType: type,
        title: type === 1 ? "서비스 이용약관" : "개인정보 처리방침",
        content:
          type === 1
            ? "서비스 이용약관 전문입니다."
            : "개인정보 처리방침 전문입니다.",
        enforcedAt: "2026-01-01",
      }));
  });

  it("validates login inputs before calling the session service", () => {
    renderWithClient(<LoginScreenRoute />);

    fireEvent.changeText(screen.getByTestId("login-id-input"), " ");
    fireEvent.changeText(screen.getByTestId("login-password-input"), " ");
    fireEvent.press(screen.getByText("로그인"));

    expect(screen.getByText("아이디를 입력해주세요.")).toBeTruthy();
    expect(screen.getByText("비밀번호를 입력해주세요.")).toBeTruthy();
    fireEvent(screen.getByTestId("login-id-input"), "focus");
    expect(
      StyleSheet.flatten(
        screen.getByTestId("login-id-input-focus-ring").props.style,
      ),
    ).toMatchObject({
      borderColor: theme.colors.dangerText,
      borderWidth: 2,
    });
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  });

  it("keeps the login flow slightly above center when the keyboard changes height", () => {
    renderWithClient(<LoginScreenRoute />);

    const scroll = screen.getByTestId("login-scroll");
    expect(scroll.props).toMatchObject({
      automaticallyAdjustKeyboardInsets: Platform.OS === "ios",
      keyboardShouldPersistTaps: "handled",
    });
    expect(
      StyleSheet.flatten(screen.getByTestId("login-content").props.style),
    ).toMatchObject({
      flexGrow: 1,
      justifyContent: "space-between",
      paddingTop: theme.spacing[8],
      paddingBottom: theme.spacing[6],
    });

    fireEvent(scroll, "layout", {
      nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 800 } },
    });
    expect(
      StyleSheet.flatten(
        screen.getByTestId("login-scroll").props.contentContainerStyle,
      ),
    ).toMatchObject({ minHeight: 800 });

    fireEvent(screen.getByTestId("login-scroll"), "layout", {
      nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 420 } },
    });
    expect(
      StyleSheet.flatten(
        screen.getByTestId("login-scroll").props.contentContainerStyle,
      ),
    ).toMatchObject({ minHeight: 800 });
  });

  it("draws login focus on the full input surface", () => {
    renderWithClient(<LoginScreenRoute />);

    const input = screen.getByTestId("login-id-input");
    const container = screen.getByTestId("login-id-input-container");

    expect(StyleSheet.flatten(input.props.style)).toMatchObject({
      outlineColor: "transparent",
      outlineWidth: 0,
    });
    fireEvent(input, "focus");
    expect(
      StyleSheet.flatten(
        screen.getByTestId("login-id-input-focus-ring").props.style,
      ),
    ).toMatchObject({
      borderColor: theme.colors.primary,
      borderWidth: 2,
    });
    expect(StyleSheet.flatten(container.props.style)).toMatchObject({
      minHeight: 48,
    });
  });

  it("toggles password visibility without a recovery link", () => {
    renderWithClient(<LoginScreenRoute />);
    const password = screen.getByTestId("login-password-input");

    expect(password.props.secureTextEntry).toBe(true);
    // 비밀번호 칸은 영문 자판으로 연다(한글 자판으로는 iOS 비밀번호 칸에 입력되지 않음)
    expect(password.props.keyboardType).toBe("ascii-capable");
    fireEvent.press(screen.getByLabelText("비밀번호 보기"));
    expect(
      screen.getByTestId("login-password-input").props.secureTextEntry,
    ).toBe(false);
    expect(screen.queryByText("비밀번호 찾기")).toBeNull();
    expect(screen.queryByText("비밀번호 찾기는 준비 중입니다")).toBeNull();
  });

  it("stores the login session before entering the home screen", async () => {
    renderWithClient(<LoginScreenRoute />);

    fireEvent.changeText(screen.getByTestId("login-id-input"), "admin");
    fireEvent.changeText(screen.getByTestId("login-password-input"), "admin");
    fireEvent.press(screen.getByText("로그인"));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"), {
      timeout: 5000,
    });
    expect(SecureStore.setItemAsync).toHaveBeenNthCalledWith(
      1,
      "ylmc.refresh_token",
      "mock-refresh-token",
    );
    expect(SecureStore.setItemAsync).toHaveBeenNthCalledWith(
      2,
      "ylmc.access_token",
      "mock-access-token",
    );
    expect(useAuthStore.getState()).toMatchObject({
      isLoggedIn: true,
      status: "authenticated",
    });
  });

  it("saves the login id when remember id is checked", async () => {
    renderWithClient(<LoginScreenRoute />);

    fireEvent.changeText(screen.getByTestId("login-id-input"), "admin");
    fireEvent.changeText(screen.getByTestId("login-password-input"), "admin");

    const rememberCheckbox = screen.getByTestId("login-remember-id");
    expect(rememberCheckbox.props.accessibilityState.checked).toBe(false);

    fireEvent.press(rememberCheckbox);
    expect(rememberCheckbox.props.accessibilityState.checked).toBe(true);

    fireEvent.press(screen.getByText("로그인"));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      "ylmc.saved_login_id",
      "admin",
    );
  });

  it("restores the saved login id and checks the box on mount", async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce("saveduser");

    renderWithClient(<LoginScreenRoute />);

    await waitFor(() => {
      expect(screen.getByTestId("login-id-input").props.value).toBe(
        "saveduser",
      );
      expect(
        screen.getByTestId("login-remember-id").props.accessibilityState
          .checked,
      ).toBe(true);
    });
  });

  it("rejects the previous mock login credentials", async () => {
    renderWithClient(<LoginScreenRoute />);

    fireEvent.changeText(screen.getByTestId("login-id-input"), "gracekim");
    fireEvent.changeText(
      screen.getByTestId("login-password-input"),
      "password",
    );
    fireEvent.press(screen.getByText("로그인"));

    expect(
      await screen.findByText("아이디 또는 비밀번호를 확인해주세요."),
    ).toBeTruthy();
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalledWith("/");
  });

  it("does not blame the password when the server fails", async () => {
    jest.spyOn(authAdapter, "login").mockRejectedValue(
      new ApiError({
        code: "COMMON500",
        message: "internal detail",
        status: 500,
      }),
    );
    renderWithClient(<LoginScreenRoute />);

    fireEvent.changeText(screen.getByTestId("login-id-input"), "admin");
    fireEvent.changeText(screen.getByTestId("login-password-input"), "admin");
    fireEvent.press(screen.getByText("로그인"));

    expect(
      await screen.findByText(
        "지금은 로그인할 수 없어요. 잠시 후 다시 시도해주세요.",
      ),
    ).toBeTruthy();
  });

  it.each([
    ["expired", "로그인이 만료됐어요"],
    ["signedUp", "가입이 끝났어요"],
  ] as const)("explains why the login screen opened (%s)", (notice, title) => {
    useAuthStore.getState().setAnonymous(notice);
    renderWithClient(<LoginScreenRoute />);

    expect(screen.getByText(title)).toBeTruthy();
  });

  it("shows a duplicate-check failure on the id field", async () => {
    jest.mocked(authService.checkMemberAvailability).mockRejectedValueOnce(
      new ApiError({
        code: "NETWORK_ERROR",
        message: "네트워크 연결을 확인해주세요.",
        status: 0,
      }),
    );
    renderWithClient(<SignupScreenRoute />);

    fireEvent.changeText(screen.getByPlaceholderText("아이디"), "newmember");
    fireEvent.press(screen.getByTestId("signup-check-id"));

    expect(
      await screen.findByText("네트워크 연결을 확인해주세요."),
    ).toBeTruthy();
  });

  it("shows that a new member id is available", async () => {
    renderWithClient(<SignupScreenRoute />);

    fireEvent.changeText(screen.getByPlaceholderText("아이디"), "newmember");
    fireEvent.press(screen.getByTestId("signup-check-id"));

    await waitFor(() =>
      expect(screen.getByText("사용할 수 있는 아이디예요")).toBeTruthy(),
    );
  });

  it("starts the signup form below the glass header with a scroll fallback", () => {
    renderWithClient(<SignupScreenRoute />);

    // 진행 막대는 반투명 상단바 안에 함께 고정된다.
    expect(
      screen.getByTestId("signup-top-bar").findAllByProps({
        testID: "signup-progress",
      }).length,
    ).toBeGreaterThan(0);
    const signupScroll = screen.getByTestId("signup-scroll");
    expect(signupScroll.props.keyboardShouldPersistTaps).toBe("handled");
    // 안전 영역(테스트 24) + 상단바 아래에서 시작한다(진행 막대 높이는 onLayout 으로 더해짐).
    expect(
      StyleSheet.flatten(signupScroll.props.contentContainerStyle),
    ).toMatchObject({
      paddingTop: 24 + theme.size.topbarHeight + theme.spacing[5],
    });
  });

  it("draws signup focus on the full input surface", () => {
    renderWithClient(<SignupScreenRoute />);

    const input = screen.getByTestId("signup-id-input");
    const container = screen.getByTestId("signup-id-input-container");

    expect(StyleSheet.flatten(input.props.style)).toMatchObject({
      outlineColor: "transparent",
      outlineWidth: 0,
    });
    fireEvent(input, "focus");
    expect(
      StyleSheet.flatten(
        screen.getByTestId("signup-id-input-focus-ring").props.style,
      ),
    ).toMatchObject({
      borderColor: theme.colors.primary,
      borderWidth: 2,
    });
    expect(StyleSheet.flatten(container.props.style)).toMatchObject({
      minHeight: 48,
    });
  });

  it("toggles signup password visibility with accessible controls", () => {
    renderWithClient(<SignupScreenRoute />);
    const visibilityButtons = screen.getAllByLabelText("비밀번호 보기");

    expect(visibilityButtons).toHaveLength(1);
    expect(
      screen.getByTestId("signup-password-input").props.secureTextEntry,
    ).toBe(true);
    expect(screen.getByTestId("signup-password-input").props.keyboardType).toBe(
      "ascii-capable",
    );
    fireEvent.press(visibilityButtons[0]);
    expect(
      screen.getByTestId("signup-password-input").props.secureTextEntry,
    ).toBe(false);
  });

  it("shows that a known member id is unavailable", async () => {
    renderWithClient(<SignupScreenRoute />);

    fireEvent.changeText(screen.getByPlaceholderText("아이디"), "admin");
    fireEvent.press(screen.getByTestId("signup-check-id"));

    await waitFor(() =>
      expect(screen.getByText("이미 사용 중인 아이디예요")).toBeTruthy(),
    );
  });

  it("invalidates an available id result when the input changes", async () => {
    renderWithClient(<SignupScreenRoute />);

    fireEvent.changeText(screen.getByTestId("signup-id-input"), "newmember");
    fireEvent.press(screen.getByTestId("signup-check-id"));
    await screen.findByText("사용할 수 있는 아이디예요");

    fireEvent.changeText(
      screen.getByTestId("signup-password-input"),
      "password1",
    );
    fireEvent.changeText(
      screen.getByTestId("signup-id-input"),
      "anothermember",
    );
    fireEvent.changeText(screen.getByTestId("signup-name-input"), "새성도");
    fireEvent.changeText(
      screen.getByTestId("signup-phone-input"),
      "01012345678",
    );
    expect(screen.getByTestId("signup-phone-input").props.value).toBe(
      "010-1234-5678",
    );
    fireEvent.changeText(
      screen.getByTestId("signup-email-input"),
      "new-member@example.com",
    );
    fireEvent.press(screen.getByTestId("signup-check-email"));
    await screen.findByText("사용할 수 있는 이메일이에요");
    fireEvent.press(screen.getByTestId("signup-terms-all"));
    fireEvent.press(screen.getByTestId("signup-submit"));

    expect(
      screen.getByText("아이디를 확인하고 있어요. 확인되면 다시 눌러주세요."),
    ).toBeTruthy();
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  });

  it("keeps the signup button pressable and points to the first missing field", () => {
    renderWithClient(<SignupScreenRoute />);

    expect(
      screen.getByTestId("signup-submit").props.accessibilityState.disabled,
    ).toBe(false);
    fireEvent.press(screen.getByTestId("signup-submit"));

    expect(screen.getByText("아이디는 3자 이상 입력해주세요.")).toBeTruthy();
    expect(screen.getByText("비밀번호는 8자 이상 입력해주세요.")).toBeTruthy();
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  });

  it("asks before leaving signup with typed input", () => {
    const original = useRouter();
    const back = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ ...original, back } as never);
    router.canGoBack = jest.fn(() => true);
    renderWithClient(<SignupScreenRoute />);

    fireEvent.changeText(screen.getByTestId("signup-id-input"), "newmember");
    fireEvent.press(screen.getByLabelText("뒤로"));
    expect(screen.getByText("작성 중인 내용이 사라져요")).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
    fireEvent.press(screen.getByText("나가기"));
    expect(back).toHaveBeenCalledTimes(1);
    jest.mocked(useRouter).mockReturnValue(original);
  });

  it("requires an available email before signup", async () => {
    renderWithClient(<SignupScreenRoute />);

    fireEvent.changeText(screen.getByTestId("signup-id-input"), "newmember");
    fireEvent.press(screen.getByTestId("signup-check-id"));
    await screen.findByText("사용할 수 있는 아이디예요");
    fireEvent.changeText(
      screen.getByTestId("signup-password-input"),
      "password1",
    );
    fireEvent.changeText(screen.getByTestId("signup-name-input"), "새성도");
    fireEvent.changeText(
      screen.getByTestId("signup-phone-input"),
      "01012345678",
    );
    fireEvent.changeText(
      screen.getByTestId("signup-email-input"),
      "new-member@example.com",
    );
    fireEvent.press(screen.getByTestId("signup-terms-all"));
    fireEvent.press(screen.getByTestId("signup-submit"));

    expect(
      screen.getByText("이메일을 확인하고 있어요. 확인되면 다시 눌러주세요."),
    ).toBeTruthy();
    // 따로 누를 확인 버튼이 없으므로 가입 버튼이 확인을 다시 보낸다.
    await waitFor(() =>
      expect(authAdapter.checkAvailability).toHaveBeenCalledWith({
        searchType: "email",
        searchValue: "new-member@example.com",
      }),
    );
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  });

  it("shows that a known email is unavailable", async () => {
    renderWithClient(<SignupScreenRoute />);

    fireEvent.changeText(screen.getByTestId("signup-id-input"), "newmember");
    fireEvent.press(screen.getByTestId("signup-check-id"));
    await screen.findByText("사용할 수 있는 아이디예요");
    fireEvent.changeText(
      screen.getByTestId("signup-password-input"),
      "password1",
    );

    fireEvent.changeText(
      screen.getByTestId("signup-email-input"),
      "admin@ylmc.local",
    );
    fireEvent.press(screen.getByTestId("signup-check-email"));

    await waitFor(() =>
      expect(screen.getByText("이미 사용 중인 이메일이에요")).toBeTruthy(),
    );
  });

  it("stores a signup session after checking id availability", async () => {
    renderWithClient(<SignupScreenRoute />);

    fireEvent.changeText(screen.getByTestId("signup-id-input"), "newmember");
    fireEvent.press(screen.getByTestId("signup-check-id"));
    await screen.findByText("사용할 수 있는 아이디예요");
    fireEvent.changeText(
      screen.getByTestId("signup-password-input"),
      "password1",
    );
    fireEvent.changeText(screen.getByTestId("signup-name-input"), "새성도");
    fireEvent.changeText(
      screen.getByTestId("signup-phone-input"),
      "01012345678",
    );
    fireEvent.changeText(
      screen.getByTestId("signup-email-input"),
      "new-member@example.com",
    );
    fireEvent.press(screen.getByTestId("signup-check-email"));
    await screen.findByText("사용할 수 있는 이메일이에요");
    // 약관 동의 전에 누르면 약관 칸 아래에 이유를 적고 가입하지 않는다
    fireEvent.press(screen.getByTestId("signup-submit"));
    expect(screen.getByText("필수 약관에 동의해주세요.")).toBeTruthy();
    expect(router.replace).not.toHaveBeenCalled();
    fireEvent.press(screen.getByTestId("signup-terms-all"));
    expect(screen.queryByText("필수 약관에 동의해주세요.")).toBeNull();
    fireEvent.press(screen.getByTestId("signup-submit"));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"), {
      timeout: 5000,
    });
    expect(SecureStore.setItemAsync).toHaveBeenCalledTimes(2);
    expect(useAuthStore.getState()).toMatchObject({
      currentUser: { id: "member-newmember", name: "새성도" },
      isLoggedIn: true,
      status: "authenticated",
    });
  });

  it("clears both tokens and becomes anonymous when logout cleanup partially fails", async () => {
    const replace = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ replace } as never);
    jest
      .mocked(SecureStore.deleteItemAsync)
      .mockRejectedValueOnce(new Error("keystore delete failed"))
      .mockResolvedValueOnce(undefined);
    useAuthStore.getState().setAuthenticated(TEST_USER);
    renderWithClient(<MyPageScreen />);

    fireEvent.press(screen.getByTestId("mypage-logout"));
    const logoutButtons = screen.getAllByText("로그아웃");
    fireEvent.press(logoutButtons[logoutButtons.length - 1]);

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(
      "ylmc.access_token",
    );
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(
      "ylmc.refresh_token",
    );
    expect(useAuthStore.getState()).toMatchObject({
      currentUser: null,
      isLoggedIn: false,
      status: "anonymous",
    });
  });

  it("converts uppercase login ID to lowercase while keeping characters for validation", () => {
    renderWithClient(<LoginScreenRoute />);
    const idInput = screen.getByTestId("login-id-input");

    fireEvent.changeText(idInput, "AdminUser123!@#한글");
    expect(idInput.props.value).toBe("adminuser123!@#한글");
  });

  it("converts uppercase signup ID to lowercase while keeping characters for validation", () => {
    renderWithClient(<SignupScreenRoute />);
    const idInput = screen.getByTestId("signup-id-input");

    fireEvent.changeText(idInput, "NewUser99!홍길동");
    expect(idInput.props.value).toBe("newuser99!홍길동");
  });

  it("renders single password input with criteria, terms agreement and sheet, and blur check", async () => {
    renderWithClient(<SignupScreenRoute />);

    // Single password input check
    expect(screen.getByTestId("signup-password-input")).toBeTruthy();
    expect(screen.queryByTestId("signup-password-confirm-input")).toBeNull();
    expect(screen.getByText("8자 이상")).toBeTruthy();
    expect(screen.getByText("영문·숫자 조합")).toBeTruthy();

    // Auto blur availability check on ID
    fireEvent.changeText(screen.getByTestId("signup-id-input"), "newmember");
    fireEvent(screen.getByTestId("signup-id-input"), "blur");
    await screen.findByText("사용할 수 있는 아이디예요");

    // Complete password to unlock Card 2
    fireEvent.changeText(
      screen.getByTestId("signup-password-input"),
      "password1",
    );

    // Complete Card 2 to unlock Card 3 (terms)
    fireEvent.changeText(screen.getByTestId("signup-name-input"), "새성도");
    fireEvent.changeText(
      screen.getByTestId("signup-phone-input"),
      "01012345678",
    );
    fireEvent.changeText(
      screen.getByTestId("signup-email-input"),
      "new-member@example.com",
    );

    // Terms agreement checkboxes and sheet viewer
    const termsAll = screen.getByTestId("signup-terms-all");
    expect(termsAll.props.accessibilityState.checked).toBe(false);
    // 가입 버튼은 늘 눌리고, 약관 동의 전에 누르면 이유를 알려 준다
    expect(
      screen.getByTestId("signup-submit").props.accessibilityState.disabled,
    ).toBe(false);
    expect(screen.getByText("전체 동의하기")).toBeTruthy();
    // 약관은 서버에 있는 필수 2개만, "꼭 동의해야 해요" 묶음으로
    expect(screen.getByText("꼭 동의해야 해요")).toBeTruthy();
    expect(screen.getAllByText("전문 보기")).toHaveLength(2);

    // 전문 보기 → 하단 시트
    fireEvent.press(screen.getByTestId("signup-terms-tos-view"));
    expect(await screen.findByText("시행일자: 2026년 1월 1일")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("닫기"));
    expect(screen.queryByText("시행일자: 2026년 1월 1일")).toBeNull();

    // 필수 두 개를 하나씩 체크하면 전체 동의도 켜진다
    fireEvent.press(screen.getByTestId("signup-terms-tos"));
    fireEvent.press(screen.getByTestId("signup-terms-privacy"));
    expect(
      screen.getByTestId("signup-terms-all").props.accessibilityState.checked,
    ).toBe(true);
    // 이메일 중복 확인을 안 했으면 약관보다 앞 단계인 이메일 칸을 먼저 알려 준다
    fireEvent.press(screen.getByTestId("signup-submit"));
    expect(
      screen.getByText("이메일을 확인하고 있어요. 확인되면 다시 눌러주세요."),
    ).toBeTruthy();
  });

  it("shows an error in the terms sheet when the policy fetch fails", async () => {
    jest
      .spyOn(siteContentService, "getActiveSitePolicy")
      .mockRejectedValue(new Error("INVALID_RESPONSE"));
    renderWithClient(<SignupScreenRoute />);
    fireEvent.changeText(screen.getByTestId("signup-id-input"), "newmember");
    fireEvent(screen.getByTestId("signup-id-input"), "blur");
    await screen.findByText("사용할 수 있는 아이디예요");
    fireEvent.changeText(
      screen.getByTestId("signup-password-input"),
      "password1",
    );
    fireEvent.changeText(screen.getByTestId("signup-name-input"), "새성도");
    fireEvent.changeText(
      screen.getByTestId("signup-email-input"),
      "new-member@example.com",
    );

    fireEvent.press(screen.getByTestId("signup-terms-privacy-view"));
    expect(
      await screen.findByText("약관을 불러오지 못했어요. 다시 시도해주세요."),
    ).toBeTruthy();
    expect(screen.queryByText("등록된 약관 내용이 없어요.")).toBeNull();
  });

  it("shows the signup step progress above the form", async () => {
    renderWithClient(<SignupScreenRoute />);
    const progress = () => screen.getByTestId("signup-progress");

    expect(progress().props.accessibilityLabel).toBe("1 / 3단계 · 계정 정보");
    expect(progress().props.accessibilityValue.now).toBe(0);

    fireEvent.changeText(screen.getByTestId("signup-id-input"), "newmember");
    fireEvent(screen.getByTestId("signup-id-input"), "blur");
    await screen.findByText("사용할 수 있는 아이디예요");
    fireEvent.changeText(
      screen.getByTestId("signup-password-input"),
      "password1",
    );

    expect(progress().props.accessibilityLabel).toBe("2 / 3단계 · 기본 정보");
    expect(progress().props.accessibilityValue.text).toBe("1단계 완료");
  });

  it("reveals cards progressively as each section is completed", async () => {
    renderWithClient(<SignupScreenRoute />);

    // Initially only Section 1 is visible
    expect(screen.getByTestId("signup-id-input")).toBeTruthy();
    expect(screen.getByTestId("signup-password-input")).toBeTruthy();
    expect(screen.queryByTestId("signup-name-input")).toBeNull();
    expect(screen.queryByTestId("signup-terms-all")).toBeNull();

    // Complete Section 1
    fireEvent.changeText(screen.getByTestId("signup-id-input"), "newmember");
    fireEvent.press(screen.getByTestId("signup-check-id"));
    await screen.findByText("사용할 수 있는 아이디예요");
    fireEvent.changeText(
      screen.getByTestId("signup-password-input"),
      "password1",
    );

    // Section 2 is now revealed
    expect(screen.getByTestId("signup-name-input")).toBeTruthy();
    expect(screen.getByTestId("signup-phone-input")).toBeTruthy();
    expect(screen.getByTestId("signup-email-input")).toBeTruthy();
    expect(screen.queryByTestId("signup-terms-all")).toBeNull();

    // Name and phone chips are removed for minimal UI, email criteria chips remain
    expect(screen.queryByText("2~10자")).toBeNull();
    expect(screen.queryByText("한글만 입력")).toBeNull();
    expect(screen.queryByText("010 시작")).toBeNull();
    expect(screen.queryByText("10~11자리")).toBeNull();
    expect(screen.getByText("이메일 형식")).toBeTruthy();
    expect(screen.getByText("중복 확인 완료")).toBeTruthy();

    // Entering an incomplete or invalid name does NOT prematurely show error while typing (e.g. intermediate jamo "이ㅅ")
    fireEvent.changeText(screen.getByTestId("signup-name-input"), "이ㅅ");
    expect(screen.queryByText("이름은 한글만 입력할 수 있어요.")).toBeNull();

    // Leaving field with invalid name shows error on blur and does not unlock Section 3
    fireEvent.changeText(screen.getByTestId("signup-name-input"), "John");
    fireEvent(screen.getByTestId("signup-name-input"), "blur");
    expect(screen.getByText("이름은 한글만 입력할 수 있어요.")).toBeTruthy();
    fireEvent.changeText(
      screen.getByTestId("signup-phone-input"),
      "01012345678",
    );
    fireEvent.changeText(
      screen.getByTestId("signup-email-input"),
      "hong@example.com",
    );
    expect(screen.queryByTestId("signup-terms-all")).toBeNull();

    fireEvent.changeText(screen.getByTestId("signup-name-input"), "홍길동1");
    fireEvent(screen.getByTestId("signup-name-input"), "blur");
    expect(screen.getByText("이름은 한글만 입력할 수 있어요.")).toBeTruthy();
    expect(screen.queryByTestId("signup-terms-all")).toBeNull();

    // Complete Section 2 with valid Korean name clears error
    fireEvent.changeText(screen.getByTestId("signup-name-input"), "홍길동");
    expect(screen.queryByText("이름은 한글만 입력할 수 있어요.")).toBeNull();
    fireEvent.changeText(
      screen.getByTestId("signup-phone-input"),
      "01012345678",
    );
    fireEvent.changeText(
      screen.getByTestId("signup-email-input"),
      "hong@example.com",
    );

    // Section 3 (terms) is now revealed at top, while Section 2 and Section 1 remain fully expanded below
    expect(screen.getByTestId("signup-terms-all")).toBeTruthy();
    expect(screen.getByTestId("signup-name-input")).toBeTruthy();
    expect(screen.getByTestId("signup-id-input")).toBeTruthy();

    // All fields are directly editable without needing summary expand buttons
    fireEvent.changeText(screen.getByTestId("signup-name-input"), "새이름");
    expect(screen.getByTestId("signup-name-input").props.value).toBe("새이름");

    fireEvent.changeText(screen.getByTestId("signup-id-input"), "newid");
    expect(screen.getByTestId("signup-id-input").props.value).toBe("newid");
  });
});
