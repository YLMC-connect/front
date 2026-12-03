import type { AuthAdapter } from "./authAdapter";
import type { AuthSession, LoginInput, SignupInput } from "../types/auth";
import type { Member } from "../types/common";

export interface AuthTokenStore {
  getTokens(): Promise<{
    accessToken: string | null;
    refreshToken: string | null;
  }>;
  getRefreshToken(): Promise<string | null>;
  setTokens(accessToken: string, refreshToken: string): Promise<void>;
  clear(): Promise<void>;
}

export interface AuthStateWriter {
  setRestoring(): void;
  setAuthenticated(member: Member): void;
  setAnonymous(): void;
  setUnavailable(): void;
}

type AuthSessionManagerOptions = {
  adapter: AuthAdapter;
  tokenStore: AuthTokenStore;
  state: AuthStateWriter;
  /** 이전 사용자의 화면 데이터(쿼리 캐시·기기 저장분)를 지운다. 세션이 끝나거나 새로 시작될 때 부른다. */
  clearUserData: () => Promise<void>;
};

/**
 * 서버가 refresh token 을 분명히 거절했는지. 서버는 만료·불일치·정지 계정을 모두 401 로 돌려준다(400·403 도 거절로 본다).
 * 네트워크 오류(status 0)·서버 오류(5xx)·알 수 없는 응답은 거절이 아니므로 저장된 로그인을 지우지 않는다.
 */
function isRefreshRejected(error: unknown) {
  if (typeof error !== "object" || error === null || !("status" in error)) {
    return false;
  }
  const { status } = error as { status: unknown };
  // 429(요청 제한)·408(시간 초과) 같은 일시적 4xx 로는 로그인을 끝내지 않는다.
  return status === 400 || status === 401 || status === 403;
}

class MissingRefreshTokenError extends Error {
  constructor() {
    super("저장된 refresh token이 없습니다.");
    this.name = "MissingRefreshTokenError";
  }
}

/** refresh 가 이 오류로 실패하면 로그인을 끝낸다. restore 도 같은 기준으로 연결 불가와 구분한다. */
function endsSession(error: unknown) {
  return error instanceof MissingRefreshTokenError || isRefreshRejected(error);
}

function isUnauthorized(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    error.status === 401
  );
}

export function createAuthSessionManager({
  adapter,
  tokenStore,
  state,
  clearUserData,
}: AuthSessionManagerOptions) {
  let refreshPromise: Promise<AuthSession> | null = null;

  const persistSession = async (session: AuthSession) => {
    await tokenStore.setTokens(session.accessToken, session.refreshToken);
    state.setAuthenticated(session.member);
    return session;
  };

  const logout = async () => {
    try {
      await tokenStore.clear();
    } finally {
      state.setAnonymous();
      await clearUserData().catch(() => undefined);
    }
  };

  const startSession = async (sessionPromise: Promise<AuthSession>) => {
    try {
      const session = await sessionPromise;
      // 다른 사용자가 로그인해도 이전 사용자의 데이터가 보이지 않게 새 세션 시작 전에 비운다.
      await clearUserData().catch(() => undefined);
      return await persistSession(session);
    } catch (error) {
      await logout().catch(() => undefined);
      throw error;
    }
  };

  const refresh = () => {
    if (!refreshPromise) {
      refreshPromise = (async () => {
        try {
          const refreshToken = await tokenStore.getRefreshToken();
          if (!refreshToken) throw new MissingRefreshTokenError();

          const session = await adapter.refresh(refreshToken);
          return await persistSession(session);
        } catch (error) {
          // 서버가 거절했을 때만 로그인을 끝낸다. 연결이 잠깐 끊긴 것만으로 로그인이 풀리지 않게 한다.
          if (endsSession(error)) await logout().catch(() => undefined);
          throw error;
        }
      })().finally(() => {
        refreshPromise = null;
      });
    }

    return refreshPromise;
  };

  return {
    async login(input: LoginInput) {
      return startSession(adapter.login(input));
    },

    async signup(input: SignupInput) {
      return startSession(adapter.signup(input));
    },

    async restore() {
      state.setRestoring();
      let accessToken: string | null;
      let refreshToken: string | null;
      try {
        ({ accessToken, refreshToken } = await tokenStore.getTokens());
      } catch (error) {
        state.setUnavailable();
        throw error;
      }

      if (!refreshToken) {
        if (accessToken) await tokenStore.clear().catch(() => undefined);
        state.setAnonymous();
        return null;
      }

      // 재발급이 거절되면 refresh 가 익명으로 바꾼다. 그 밖의 실패는 토큰을 둔 채 연결 불가로 둔다.
      const restoreByRefresh = () =>
        refresh().catch((error: unknown) => {
          if (!endsSession(error)) state.setUnavailable();
          throw error;
        });

      if (!accessToken) return restoreByRefresh();

      try {
        const member = await adapter.getCurrentMember();
        state.setAuthenticated(member);
        return member;
      } catch (error) {
        if (isUnauthorized(error)) return restoreByRefresh();
        state.setUnavailable();
        throw error;
      }
    },

    refresh,
    logout,
  };
}
