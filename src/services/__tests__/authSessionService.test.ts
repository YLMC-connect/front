import { SignupCompletedError, type AuthAdapter } from "../authAdapter";
import {
  createAuthSessionManager,
  type AuthStateWriter,
  type AuthTokenStore,
} from "../authSessionService";
import type { AuthSession } from "../../types/auth";
import type { Member } from "../../types/common";

const TEST_USER: Member = {
  id: "member-001",
  name: "김은혜",
  role: "USER",
  department: "소망목장",
  phone: "010-2345-6789",
};

const session: AuthSession = {
  accessToken: "access-token",
  refreshToken: "refresh-token",
  member: TEST_USER,
};

function setup() {
  const adapter: jest.Mocked<AuthAdapter> = {
    checkAvailability: jest.fn().mockResolvedValue({ available: true }),
    login: jest.fn().mockResolvedValue(session),
    signup: jest.fn().mockResolvedValue(session),
    refresh: jest.fn().mockResolvedValue({
      ...session,
      accessToken: "refreshed-access-token",
      refreshToken: "rotated-refresh-token",
    }),
    getCurrentMember: jest.fn().mockResolvedValue(TEST_USER),
    updateCurrentMember: jest.fn().mockResolvedValue(TEST_USER),
    changePassword: jest.fn().mockResolvedValue(undefined),
    withdraw: jest.fn().mockResolvedValue(undefined),
  };
  const tokenStore: jest.Mocked<AuthTokenStore> = {
    getTokens: jest.fn().mockResolvedValue({
      accessToken: "access-token",
      refreshToken: "refresh-token",
    }),
    getRefreshToken: jest.fn().mockResolvedValue("refresh-token"),
    setTokens: jest.fn().mockResolvedValue(undefined),
    clear: jest.fn().mockResolvedValue(undefined),
  };
  const state: jest.Mocked<AuthStateWriter> = {
    setRestoring: jest.fn(),
    setAuthenticated: jest.fn(),
    setAnonymous: jest.fn(),
    setUnavailable: jest.fn(),
  };
  const clearUserData = jest.fn().mockResolvedValue(undefined);
  const manager = createAuthSessionManager({
    adapter,
    tokenStore,
    state,
    clearUserData,
  });

  return { adapter, tokenStore, state, clearUserData, manager };
}

describe("authSessionService", () => {
  it("stores tokens before marking a login as authenticated", async () => {
    const { adapter, tokenStore, state, manager } = setup();

    await manager.login({ id: "admin", password: "admin" });

    expect(adapter.login).toHaveBeenCalledWith({
      id: "admin",
      password: "admin",
    });
    expect(tokenStore.setTokens).toHaveBeenCalledWith(
      "access-token",
      "refresh-token",
    );
    expect(tokenStore.setTokens.mock.invocationCallOrder[0]).toBeLessThan(
      state.setAuthenticated.mock.invocationCallOrder[0],
    );
    expect(state.setAuthenticated).toHaveBeenCalledWith(TEST_USER);
  });

  it("로그인하면 승인 상태까지 받은 뒤 로그인으로 바꾼다", async () => {
    const { adapter, state, manager } = setup();
    const pending: Member = { ...TEST_USER, approval: "pending" };
    adapter.getCurrentMember.mockResolvedValue(pending);

    const result = await manager.login({ id: "admin", password: "admin" });

    expect(result.member.approval).toBe("pending");
    expect(state.setAuthenticated).toHaveBeenCalledTimes(1);
    expect(state.setAuthenticated).toHaveBeenCalledWith(pending);
  });

  it("회원 정보를 못 받아도 가입 응답의 승인 상태로 로그인한다", async () => {
    const { adapter, state, manager } = setup();
    const pending: Member = { ...TEST_USER, approval: "pending" };
    adapter.signup.mockResolvedValue({ ...session, member: pending });
    adapter.getCurrentMember.mockRejectedValue({ status: 0 });

    await manager.signup({} as never);

    expect(state.setAuthenticated).toHaveBeenCalledWith(pending);
  });

  it("앱을 켜며 토큰을 다시 받을 때도 승인 상태를 받기 전에 홈을 열지 않는다", async () => {
    const { adapter, tokenStore, state, manager } = setup();
    const pending: Member = { ...TEST_USER, approval: "pending" };
    tokenStore.getTokens.mockResolvedValue({
      accessToken: null,
      refreshToken: "refresh-token",
    });
    adapter.getCurrentMember.mockResolvedValue(pending);

    await manager.restore();

    expect(state.setAuthenticated.mock.calls).toEqual([[pending]]);
  });

  it("cleans a partial session when token persistence fails", async () => {
    const { tokenStore, state, manager } = setup();
    tokenStore.setTokens.mockRejectedValue(new Error("keystore write failed"));

    await expect(
      manager.login({ id: "admin", password: "admin" }),
    ).rejects.toThrow("keystore write failed");

    expect(tokenStore.clear).toHaveBeenCalledTimes(1);
    expect(state.setAnonymous).toHaveBeenCalledTimes(1);
    expect(state.setAuthenticated).not.toHaveBeenCalled();
  });

  it("restores a stored session through the current-member adapter", async () => {
    const { adapter, state, manager } = setup();

    await expect(manager.restore()).resolves.toEqual(TEST_USER);

    expect(state.setRestoring).toHaveBeenCalledTimes(1);
    expect(adapter.getCurrentMember).toHaveBeenCalledTimes(1);
    expect(state.setAuthenticated).toHaveBeenCalledWith(TEST_USER);
  });

  it("refreshes and rotates tokens when restore receives 401", async () => {
    const { adapter, tokenStore, state, manager } = setup();
    adapter.getCurrentMember.mockRejectedValue({ status: 401 });

    await manager.restore();

    expect(adapter.refresh).toHaveBeenCalledWith("refresh-token");
    expect(tokenStore.setTokens).toHaveBeenCalledWith(
      "refreshed-access-token",
      "rotated-refresh-token",
    );
    expect(state.setAuthenticated).toHaveBeenCalledWith(TEST_USER);
  });

  it("shares one refresh request between concurrent callers", async () => {
    const { adapter, manager } = setup();

    await Promise.all([manager.refresh(), manager.refresh()]);

    expect(adapter.refresh).toHaveBeenCalledTimes(1);
  });

  it("clears tokens and authentication when the server rejects the refresh token", async () => {
    const { adapter, tokenStore, state, manager } = setup();
    adapter.refresh.mockRejectedValue({ status: 401 });

    await expect(manager.refresh()).rejects.toEqual({ status: 401 });

    expect(tokenStore.clear).toHaveBeenCalledTimes(1);
    expect(state.setAnonymous).toHaveBeenCalledTimes(1);
  });

  it("ends the session when no refresh token is stored", async () => {
    const { tokenStore, state, manager } = setup();
    tokenStore.getRefreshToken.mockResolvedValue(null);

    await expect(manager.refresh()).rejects.toThrow("refresh token");

    expect(tokenStore.clear).toHaveBeenCalledTimes(1);
    expect(state.setAnonymous).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["a network error", { status: 0 }],
    ["a server error", { status: 503 }],
    ["rate limiting", { status: 429 }],
    ["a request timeout", { status: 408 }],
    ["an unknown error", new Error("timeout")],
  ])("keeps stored tokens when refresh fails with %s", async (_, error) => {
    const { adapter, tokenStore, state, clearUserData, manager } = setup();
    adapter.refresh.mockRejectedValue(error);

    await expect(manager.refresh()).rejects.toBe(error);

    expect(tokenStore.clear).not.toHaveBeenCalled();
    expect(state.setAnonymous).not.toHaveBeenCalled();
    expect(clearUserData).not.toHaveBeenCalled();
  });

  it("marks restore unavailable and keeps tokens when refresh cannot reach the server", async () => {
    const { adapter, tokenStore, state, manager } = setup();
    adapter.getCurrentMember.mockRejectedValue({ status: 401 });
    adapter.refresh.mockRejectedValue({ status: 0 });

    await expect(manager.restore()).rejects.toEqual({ status: 0 });

    expect(tokenStore.clear).not.toHaveBeenCalled();
    expect(state.setUnavailable).toHaveBeenCalledTimes(1);
    expect(state.setAnonymous).not.toHaveBeenCalled();
  });

  it("stays anonymous when the refresh token disappears during restore", async () => {
    const { tokenStore, state, manager } = setup();
    tokenStore.getTokens.mockResolvedValue({
      accessToken: null,
      refreshToken: "refresh-token",
    });
    tokenStore.getRefreshToken.mockResolvedValue(null);

    await expect(manager.restore()).rejects.toThrow("refresh token");

    expect(state.setAnonymous).toHaveBeenCalledTimes(1);
    expect(state.setUnavailable).not.toHaveBeenCalled();
  });

  it("becomes anonymous, not unavailable, when restore's refresh is rejected", async () => {
    const { adapter, tokenStore, state, manager } = setup();
    tokenStore.getTokens.mockResolvedValue({
      accessToken: null,
      refreshToken: "refresh-token",
    });
    adapter.refresh.mockRejectedValue({ status: 401 });

    await expect(manager.restore()).rejects.toEqual({ status: 401 });

    expect(tokenStore.clear).toHaveBeenCalledTimes(1);
    expect(state.setAnonymous).toHaveBeenCalledTimes(1);
    expect(state.setUnavailable).not.toHaveBeenCalled();
  });

  it("keeps stored tokens when session restore fails for a non-auth reason", async () => {
    const { adapter, tokenStore, state, manager } = setup();
    adapter.getCurrentMember.mockRejectedValue(new Error("offline"));

    await expect(manager.restore()).rejects.toThrow("offline");

    expect(tokenStore.clear).not.toHaveBeenCalled();
    expect(state.setUnavailable).toHaveBeenCalledTimes(1);
  });

  it("leaves tokens untouched and marks restore unavailable when storage read fails", async () => {
    const { tokenStore, state, manager } = setup();
    tokenStore.getTokens.mockRejectedValue(new Error("keystore unavailable"));

    await expect(manager.restore()).rejects.toThrow("keystore unavailable");

    expect(tokenStore.clear).not.toHaveBeenCalled();
    expect(state.setUnavailable).toHaveBeenCalledTimes(1);
  });

  it("cleans a partial token pair and becomes anonymous", async () => {
    const { tokenStore, state, manager } = setup();
    tokenStore.getTokens.mockResolvedValue({
      accessToken: "orphan-access-token",
      refreshToken: null,
    });

    await expect(manager.restore()).resolves.toBeNull();

    expect(tokenStore.clear).toHaveBeenCalledTimes(1);
    expect(state.setAnonymous).toHaveBeenCalledTimes(1);
  });

  it("clears previous user data on logout", async () => {
    const { state, clearUserData, manager } = setup();

    await manager.logout();

    expect(state.setAnonymous).toHaveBeenCalledTimes(1);
    expect(clearUserData).toHaveBeenCalledTimes(1);
  });

  it("clears user data when refresh is rejected and the session ends", async () => {
    const { adapter, clearUserData, manager } = setup();
    adapter.refresh.mockRejectedValue({ status: 401 });

    await expect(manager.refresh()).rejects.toEqual({ status: 401 });

    expect(clearUserData).toHaveBeenCalledTimes(1);
  });

  it("clears previous user data before a new login is authenticated", async () => {
    const { state, clearUserData, manager } = setup();

    await manager.login({ id: "admin", password: "admin" });

    expect(clearUserData).toHaveBeenCalledTimes(1);
    expect(clearUserData.mock.invocationCallOrder[0]).toBeLessThan(
      state.setAuthenticated.mock.invocationCallOrder[0],
    );
  });

  it("keeps user data on a successful refresh", async () => {
    const { clearUserData, manager } = setup();

    await manager.refresh();

    expect(clearUserData).not.toHaveBeenCalled();
  });

  it("drops a refresh response that arrives after logout", async () => {
    const { adapter, tokenStore, state, manager } = setup();
    let release: (value: AuthSession) => void = () => undefined;
    adapter.refresh.mockReturnValue(
      new Promise((resolve) => {
        release = resolve;
      }),
    );

    const refreshing = manager.refresh();
    const outcome = expect(refreshing).rejects.toThrow("로그인 상태가 바뀌어");
    await new Promise((resolve) => setImmediate(resolve));
    await manager.logout();
    release(session);

    await outcome;
    expect(tokenStore.setTokens).not.toHaveBeenCalled();
    expect(state.setAuthenticated).not.toHaveBeenCalled();
    expect(state.setAnonymous).toHaveBeenCalledTimes(1);
  });

  it("clears tokens after a save that was already running when logout started", async () => {
    const { tokenStore, state, manager } = setup();
    const writes: string[] = [];
    let finishSave: () => void = () => undefined;
    tokenStore.setTokens.mockImplementation(
      () =>
        new Promise((resolve) => {
          finishSave = () => {
            writes.push("set");
            resolve();
          };
        }),
    );
    tokenStore.clear.mockImplementation(async () => {
      writes.push("clear");
    });

    const refreshing = manager.refresh().catch(() => undefined);
    await new Promise((resolve) => setImmediate(resolve));
    const loggingOut = manager.logout();
    finishSave();
    await Promise.all([refreshing, loggingOut]);

    expect(writes).toEqual(["set", "clear"]);
    expect(state.setAuthenticated).not.toHaveBeenCalled();
  });

  it("does not let a late request from the old session cancel a new login", async () => {
    const { adapter, tokenStore, state, manager } = setup();
    let release: (value: AuthSession) => void = () => undefined;
    adapter.login.mockReturnValue(
      new Promise((resolve) => {
        release = resolve;
      }),
    );
    tokenStore.getRefreshToken.mockResolvedValue(null);

    const loggingIn = manager.login({ id: "admin", password: "admin" });
    await expect(manager.refresh()).rejects.toThrow("로그인 상태가 바뀌어");
    release(session);

    await expect(loggingIn).resolves.toEqual(session);
    expect(state.setAuthenticated).toHaveBeenCalledWith(TEST_USER);
    expect(state.setAnonymous).not.toHaveBeenCalled();
  });

  it("drops a member response that belongs to a previous session", async () => {
    const { manager } = setup();
    let release: (value: Member) => void = () => undefined;
    const loading = manager.runInSession(
      () =>
        new Promise<Member>((resolve) => {
          release = resolve;
        }),
    );

    await manager.logout();
    release(TEST_USER);

    await expect(loading).rejects.toThrow("로그인 상태가 바뀌어");
  });

  it("tells the login screen why the session ended", async () => {
    const { adapter, state, manager } = setup();
    adapter.refresh.mockRejectedValue({ status: 401 });
    await manager.refresh().catch(() => undefined);
    expect(state.setAnonymous).toHaveBeenLastCalledWith("expired");

    await manager.logout();
    expect(state.setAnonymous).toHaveBeenLastCalledWith(undefined);

    adapter.signup.mockRejectedValue(new SignupCompletedError(new Error("x")));
    await manager
      .signup({ id: "a", password: "b", userName: "c", phone: "" })
      .catch(() => undefined);
    expect(state.setAnonymous).toHaveBeenLastCalledWith("signedUp");
  });

  it("refreshes on restore when the server no longer accepts the token signature", async () => {
    const { adapter, state, manager } = setup();
    adapter.getCurrentMember.mockRejectedValue({ status: 403 });
    adapter.refresh.mockRejectedValue({ status: 401 });

    await expect(manager.restore()).rejects.toEqual({ status: 401 });

    expect(state.setAnonymous).toHaveBeenCalledWith("expired");
    expect(state.setUnavailable).not.toHaveBeenCalled();
  });
});
