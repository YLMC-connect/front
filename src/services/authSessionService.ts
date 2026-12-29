import type {
  AuthSession,
  LoginInput,
  LoginNotice,
  SignupInput,
} from "../types/auth";
import { SignupCompletedError, type AuthAdapter } from "./authAdapter";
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
  /** notice 는 로그인 화면에 보일 안내. 사용자가 직접 로그아웃했으면 비운다. */
  setAnonymous(notice?: LoginNotice): void;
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

/** 만료된 토큰은 401, 서명이 맞지 않는 토큰(서버 키 교체 등)은 403 으로 온다. 둘 다 재발급을 시도한다. */
function isUnauthorized(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    (error.status === 401 || error.status === 403)
  );
}

/** 기다리는 사이 로그아웃했거나 다른 사용자가 로그인했다. 늦게 온 응답을 버릴 때 쓴다. */
export class SessionChangedError extends Error {
  constructor() {
    super("로그인 상태가 바뀌어 요청을 멈췄어요.");
    this.name = "SessionChangedError";
  }
}

export function createAuthSessionManager({
  adapter,
  tokenStore,
  state,
  clearUserData,
}: AuthSessionManagerOptions) {
  let refreshPromise: Promise<AuthSession> | null = null;
  /** 로그인·로그아웃마다 1씩 는다. 응답을 기다린 뒤 값이 다르면 그 응답은 지난 세션의 것이다. */
  let generation = 0;
  /** 로그인·가입 응답을 기다리는 세션 번호. 그동안 늦게 온 지난 요청이 로그인을 취소하지 않게 한다. */
  let startingGeneration: number | null = null;
  /** 앱을 켜며 로그인을 되살리는 세션 번호. 승인 상태까지 받은 뒤 restore 가 직접 로그인으로 바꾼다. */
  let restoringGeneration: number | null = null;
  /** 토큰 저장·삭제는 부른 순서대로 하나씩 한다. 저장과 삭제가 엇갈려 지운 토큰이 되살아나지 않게 한다. */
  let tokenWrites: Promise<unknown> = Promise.resolve();

  const enqueueTokenWrite = (write: () => Promise<void>) => {
    const run = tokenWrites.then(write);
    tokenWrites = run.catch(() => undefined);
    return run;
  };

  const assertCurrent = (expected: number) => {
    if (generation !== expected) throw new SessionChangedError();
  };

  const persistSession = async (session: AuthSession, expected: number) => {
    await enqueueTokenWrite(async () => {
      assertCurrent(expected);
      await tokenStore.setTokens(session.accessToken, session.refreshToken);
    });
    assertCurrent(expected);
    if (restoringGeneration !== expected) {
      state.setAuthenticated(session.member);
    }
    return session;
  };

  /** 로그인·재발급 응답에는 승인 상태가 없어 회원 정보를 따로 받는다. 못 받으면 받은 만큼만 쓴다. */
  const loadMember = async (session: AuthSession, expected: number) => {
    const member = await adapter.getCurrentMember().catch(() => session.member);
    assertCurrent(expected);
    return member;
  };

  const endSession = async (notice?: LoginNotice) => {
    const mine = ++generation;
    refreshPromise = null;
    try {
      await enqueueTokenWrite(() => tokenStore.clear());
    } finally {
      if (generation === mine) state.setAnonymous(notice);
      await clearUserData().catch(() => undefined);
    }
  };

  const startSession = async (request: () => Promise<AuthSession>) => {
    const mine = ++generation;
    startingGeneration = mine;
    refreshPromise = null;
    try {
      const session = await request();
      assertCurrent(mine);
      // 다른 사용자가 로그인해도 이전 사용자의 데이터가 보이지 않게 새 세션 시작 전에 비운다.
      await clearUserData().catch(() => undefined);
      await enqueueTokenWrite(async () => {
        assertCurrent(mine);
        await tokenStore.setTokens(session.accessToken, session.refreshToken);
      });
      assertCurrent(mine);
      const member = await loadMember(session, mine);
      state.setAuthenticated(member);
      return { ...session, member };
    } catch (error) {
      if (generation === mine) {
        await endSession(
          error instanceof SignupCompletedError ? "signedUp" : undefined,
        ).catch(() => undefined);
      }
      throw error;
    } finally {
      if (startingGeneration === mine) startingGeneration = null;
    }
  };

  const refresh = () => {
    if (startingGeneration !== null) {
      return Promise.reject<AuthSession>(new SessionChangedError());
    }
    if (refreshPromise) return refreshPromise;

    const mine = generation;
    const promise = (async () => {
      try {
        const refreshToken = await tokenStore.getRefreshToken();
        assertCurrent(mine);
        if (!refreshToken) throw new MissingRefreshTokenError();

        const session = await adapter.refresh(refreshToken);
        assertCurrent(mine);
        return await persistSession(session, mine);
      } catch (error) {
        assertCurrent(mine);
        // 서버가 거절했을 때만 로그인을 끝낸다. 연결이 잠깐 끊긴 것만으로 로그인이 풀리지 않게 한다.
        if (endsSession(error)) {
          await endSession("expired").catch(() => undefined);
        }
        throw error;
      }
    })().finally(() => {
      if (refreshPromise === promise) refreshPromise = null;
    });
    refreshPromise = promise;

    return promise;
  };

  /** 지금 세션으로 보낸 요청만 결과를 쓴다. 그사이 세션이 바뀌면 SessionChangedError 로 끝낸다. */
  const runInSession = async <T>(request: () => Promise<T>) => {
    const mine = generation;
    const result = await request();
    assertCurrent(mine);
    return result;
  };

  return {
    async login(input: LoginInput) {
      return startSession(() => adapter.login(input));
    },

    async signup(input: SignupInput) {
      return startSession(() => adapter.signup(input));
    },

    async restore() {
      const mine = generation;
      state.setRestoring();
      let accessToken: string | null;
      let refreshToken: string | null;
      try {
        ({ accessToken, refreshToken } = await tokenStore.getTokens());
      } catch (error) {
        if (generation === mine) state.setUnavailable();
        throw error;
      }
      assertCurrent(mine);

      if (!refreshToken) {
        if (accessToken) {
          await enqueueTokenWrite(() => tokenStore.clear()).catch(
            () => undefined,
          );
          assertCurrent(mine);
        }
        state.setAnonymous();
        return null;
      }

      // 재발급이 거절되면 refresh 가 익명으로 바꾼다. 그 밖의 실패는 토큰을 둔 채 연결 불가로 둔다.
      const restoreByRefresh = async () => {
        try {
          const session = await refresh();
          const member = await loadMember(session, mine);
          state.setAuthenticated(member);
          return { ...session, member };
        } catch (error) {
          if (generation === mine && !endsSession(error)) {
            state.setUnavailable();
          }
          throw error;
        }
      };

      restoringGeneration = mine;
      try {
        if (!accessToken) return await restoreByRefresh();

        let member: Member;
        try {
          member = await adapter.getCurrentMember();
          assertCurrent(mine);
        } catch (error) {
          assertCurrent(mine);
          if (isUnauthorized(error)) return await restoreByRefresh();
          state.setUnavailable();
          throw error;
        }
        state.setAuthenticated(member);
        return member;
      } finally {
        if (restoringGeneration === mine) restoringGeneration = null;
      }
    },

    refresh,
    /** 사용자가 직접 로그아웃한다. */
    logout: () => endSession(),
    runInSession,
  };
}
