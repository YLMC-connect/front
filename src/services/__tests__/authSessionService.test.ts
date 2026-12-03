import type { AuthAdapter } from "../authAdapter";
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
});
