import Constants from "expo-constants";
import { recoverAuth } from "./authRecovery";
import { secureTokenStore } from "./secureStore";
import type { ApiResponse } from "../types/api";

type BaseUrlSource = string | (() => string);
type FetchImplementation = typeof fetch;

/** 기본 요청 시간 제한. 넘기면 TIMEOUT 오류로 끝낸다(iOS 기본 60초 동안 빙글빙글 도는 것을 막는다). */
export const DEFAULT_REQUEST_TIMEOUT_MS = 15_000;
/** 사진처럼 큰 본문을 올리는 요청의 시간 제한. */
export const UPLOAD_REQUEST_TIMEOUT_MS = 60_000;

export type ApiRequestOptions = RequestInit & {
  auth?: boolean;
  /** 이 요청의 시간 제한(ms). 기본 DEFAULT_REQUEST_TIMEOUT_MS */
  timeoutMs?: number;
  /** 공통 envelope가 아닌 성공 본문만 그대로 받는다 */
  format?: "envelope" | "json";
};

export type ApiClientOptions = {
  baseUrl: BaseUrlSource;
  fetchImpl?: FetchImplementation;
  getAccessToken?: () => Promise<string | null>;
  refreshAuth?: () => Promise<void>;
  onAuthFailure?: () => Promise<void> | void;
  timeoutMs?: number;
};

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly data: unknown;

  constructor({
    code,
    message,
    status,
    data = null,
    cause,
  }: {
    code: string;
    message: string;
    status: number;
    data?: unknown;
    /** 원래 오류. 사용자 문구와 별개로 디버깅·보고에 쓴다 */
    cause?: unknown;
  }) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.data = data;
    if (cause !== undefined) this.cause = cause;
  }
}

/** 앱 설정의 API origin. extra.apiUrl → EXPO_PUBLIC_API_URL 순으로 읽고, http(s) 가 아니면 null */
export function readApiUrl(): string | null {
  const apiUrl =
    Constants.expoConfig?.extra?.apiUrl ?? process.env.EXPO_PUBLIC_API_URL;
  return typeof apiUrl === "string" && /^https?:\/\//.test(apiUrl)
    ? apiUrl
    : null;
}

function getApiBaseUrl() {
  const apiUrl = readApiUrl();
  if (!apiUrl) {
    throw new Error(
      "유효한 API URL이 app.config.ts extra.apiUrl에 필요합니다.",
    );
  }
  return apiUrl;
}

function resolveBaseUrl(source: BaseUrlSource) {
  return (typeof source === "function" ? source() : source).replace(/\/+$/, "");
}

function toHeaderRecord(headers?: HeadersInit): Record<string, string> {
  if (!headers) return {};
  if (Array.isArray(headers)) return Object.fromEntries(headers);

  if (typeof (headers as Headers).forEach === "function") {
    const record: Record<string, string> = {};
    (headers as Headers).forEach((value, key) => {
      record[key] = value;
    });
    return record;
  }

  return { ...(headers as Record<string, string>) };
}

function hasHeader(headers: Record<string, string>, name: string) {
  return Object.keys(headers).some(
    (key) => key.toLowerCase() === name.toLowerCase(),
  );
}

function isApiResponse(value: unknown): value is ApiResponse<unknown> {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<ApiResponse<unknown>>;
  return (
    typeof candidate.code === "string" &&
    typeof candidate.message === "string" &&
    "data" in candidate
  );
}

export function createApiClient({
  baseUrl,
  fetchImpl = fetch,
  getAccessToken = async () => null,
  refreshAuth,
  onAuthFailure,
  timeoutMs: defaultTimeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
}: ApiClientOptions) {
  let refreshPromise: Promise<boolean> | null = null;

  const tryRefresh = () => {
    if (!refreshAuth) return Promise.resolve(false);

    if (!refreshPromise) {
      refreshPromise = refreshAuth()
        .then(() => true)
        .catch(async () => {
          try {
            await onAuthFailure?.();
          } catch {
            // 의도된 무시: 정리(로그아웃 처리)가 실패해도 원래 401 응답을 그대로 돌려준다.
          }
          return false;
        })
        .finally(() => {
          refreshPromise = null;
        });
    }

    return refreshPromise;
  };

  const request = async <T>(
    path: string,
    options: ApiRequestOptions,
    canRefresh: boolean,
  ): Promise<T | null> => {
    const {
      auth = true,
      format = "envelope",
      timeoutMs = defaultTimeoutMs,
      ...requestInit
    } = options;
    const headers = toHeaderRecord(requestInit.headers);

    if (!hasHeader(headers, "Accept")) headers.Accept = "application/json";
    if (
      typeof requestInit.body === "string" &&
      !hasHeader(headers, "Content-Type")
    ) {
      headers["Content-Type"] = "application/json";
    }

    if (auth) {
      const accessToken = await getAccessToken();
      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    }

    const url = `${resolveBaseUrl(baseUrl)}/${path.replace(/^\/+/, "")}`;
    // 시간 제한과 부른 쪽의 취소(signal)를 하나의 신호로 묶는다.
    const controller = new AbortController();
    const outerSignal = requestInit.signal;
    let timedOut = false;
    const onOuterAbort = () => controller.abort();
    if (outerSignal?.aborted) controller.abort();
    else outerSignal?.addEventListener("abort", onOuterAbort);
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    let response: Response;
    let text: string;
    try {
      response = await fetchImpl(url, {
        ...requestInit,
        headers,
        signal: controller.signal,
      });
      text = await response.text();
    } catch (error) {
      // 부른 쪽이 취소했으면 그대로 넘긴다(react-query 가 취소로 처리한다).
      if (outerSignal?.aborted && !timedOut) throw error;
      if (timedOut) {
        throw new ApiError({
          code: "TIMEOUT",
          message: "연결이 느려요. 잠시 후 다시 시도해주세요.",
          status: 0,
          cause: error,
        });
      }
      if (__DEV__) {
        console.warn(
          `[apiClient] ${requestInit.method ?? "GET"} ${url} 요청 실패: ${String(error)}`,
        );
      }
      throw new ApiError({
        code: "NETWORK_ERROR",
        message: "네트워크 연결을 확인해주세요.",
        status: 0,
        cause: error,
      });
    } finally {
      clearTimeout(timer);
      outerSignal?.removeEventListener("abort", onOuterAbort);
    }

    let body: unknown;
    let parseError: unknown;
    try {
      body = text ? JSON.parse(text) : null;
    } catch (error) {
      // JSON 이 아닌 본문(HTML 오류 페이지 등). 아래에서 INVALID_RESPONSE 로 바뀌므로 원인만 남긴다.
      body = null;
      parseError = error;
    }

    // 서명이 맞지 않는 토큰(서버 키 교체 등)은 서버 보안 필터가 공통 envelope 없이 403 으로 막는다.
    // 권한 부족처럼 코드가 있는 403 은 재발급해도 같으므로 그대로 둔다.
    const tokenRejected =
      response.status === 401 ||
      (response.status === 403 && !isApiResponse(body));
    if (auth && canRefresh && tokenRejected) {
      const refreshed = await tryRefresh();
      if (refreshed) return request<T>(path, options, false);
    }

    if (format === "json") {
      if (!response.ok) {
        if (isApiResponse(body)) {
          throw new ApiError({
            code: body.code,
            message: body.message,
            status: response.status,
            data: body.data,
          });
        }
        throw new ApiError({
          code: "INVALID_RESPONSE",
          message: "서버 응답 형식을 확인할 수 없습니다.",
          status: response.status,
          data: body,
          cause: parseError,
        });
      }
      return body as T;
    }

    if (!isApiResponse(body)) {
      throw new ApiError({
        code: "INVALID_RESPONSE",
        message: "서버 응답 형식을 확인할 수 없습니다.",
        status: response.status,
        data: body,
        cause: parseError,
      });
    }

    if (!response.ok || body.code !== "SUCCESS") {
      throw new ApiError({
        code: body.code,
        message: body.message,
        status: response.status,
        data: body.data,
      });
    }

    return body.data as T | null;
  };

  return {
    request<T>(
      path: string,
      options: ApiRequestOptions = {},
    ): Promise<T | null> {
      return request<T>(path, options, true);
    },
  };
}

export const apiClient = createApiClient({
  baseUrl: getApiBaseUrl,
  getAccessToken: () => secureTokenStore.getAccessToken(),
  refreshAuth: recoverAuth,
});
