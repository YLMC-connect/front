import type { ComponentType } from "react";
import * as Sentry from "@sentry/react-native";
import type { Breadcrumb, ErrorEvent } from "@sentry/react-native";
import Constants from "expo-constants";
import { ApiError } from "./apiClient";

let sentryEnabled = false;

/**
 * 배포 빌드에서만 Sentry 를 켠다. 개발 빌드(__DEV__)거나 DSN 이 없으면 아무것도 보내지 않는다.
 */
export function initSentry(
  dsn: string | undefined = process.env.EXPO_PUBLIC_SENTRY_DSN,
): boolean {
  const trimmed = dsn?.trim();
  if (__DEV__ || !trimmed) return false;

  Sentry.init({
    dsn: trimmed,
    environment: readEnvironment(),
    beforeBreadcrumb: scrubBreadcrumb,
    beforeSend: scrubEvent,
  });
  sentryEnabled = true;
  return true;
}

/** 주소에서 검색어·필터(? 뒤)와 회원 아이디를 뺀다. */
function scrubUrl(url: string): string {
  return url
    .replace(/[?#].*$/, "")
    .replace(/\/(members|kick)\/[^/]+/g, "/$1/[id]");
}

/**
 * 오류 직전 기록(breadcrumb)에서 이름·아이디가 섞일 수 있는 것을 뺀다.
 * 콘솔 출력은 통째로 버리고, 주소는 경로만 남긴다.
 */
export function scrubBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb | null {
  if (breadcrumb.category === "console") return null;
  if (!breadcrumb.data) return breadcrumb;
  const data = { ...breadcrumb.data };
  for (const key of ["url", "from", "to"]) {
    if (typeof data[key] === "string") data[key] = scrubUrl(data[key]);
  }
  return { ...breadcrumb, data };
}

/** 오류 기록에 사용자 정보와 요청 내용(본문·쿠키·검색어)을 싣지 않는다. */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  const { user: _user, request: _request, ...rest } = event;
  return rest;
}

/** 빌드 종류(production·preview). 미리보기 빌드 오류가 배포 빌드 오류와 섞이지 않게 environment 로 나눈다. */
function readEnvironment(): string {
  const variant = Constants.expoConfig?.extra?.variant;
  return typeof variant === "string" && variant ? variant : "production";
}

/**
 * 화면을 그리다 난 오류(오류 경계가 잡은 오류)를 Sentry 에 남긴다. 오류 경계가 잡으면
 * 전역 처리기로 가지 않으므로 직접 보내야 한다. Sentry 를 켜지 않았으면 아무것도 안 한다.
 */
export function captureRenderError(error: unknown): void {
  if (!sentryEnabled) return;
  Sentry.captureException(error, { tags: { source: "error-boundary" } });
}

/** Sentry 를 켰을 때만 감싼다. 켜지 않은 개발 빌드에서 "wrap was called before init" 경고를 막는다. */
export function wrapWithSentry<P extends Record<string, unknown>>(
  component: ComponentType<P>,
): ComponentType<P> {
  return sentryEnabled ? Sentry.wrap(component) : component;
}

/**
 * 서버 응답 형식 오류(INVALID_RESPONSE)만 Sentry 에 남긴다.
 * 네트워크 오류·4xx 응답은 보내지 않는다. 응답 본문·메시지(개인정보 가능)는 싣지 않고,
 * 쿼리 키 앞부분(문자열 조각만)과 HTTP status 만 태그로 보낸다.
 */
export function reportInvalidResponse(
  error: unknown,
  queryKey: readonly unknown[] | undefined,
): void {
  if (!sentryEnabled) return;
  if (!(error instanceof ApiError) || error.code !== "INVALID_RESPONSE") return;
  // 4xx 는 형식이 달라도 사용자 입력 오류(예: 로그인 실패)라 보내지 않는다.
  if (error.status >= 400 && error.status < 500) return;

  const keyPrefix = (queryKey ?? [])
    .slice(0, 2)
    .filter((part): part is string => typeof part === "string")
    .join(".");

  Sentry.captureMessage("API 응답 형식 오류", {
    level: "warning",
    tags: {
      code: error.code,
      status: String(error.status),
      queryKey: keyPrefix || "unknown",
    },
    fingerprint: ["invalid-response", keyPrefix || "unknown"],
  });
}

/**
 * 목록에서 버린 응답 항목을 Sentry 에 남긴다. Sentry 를 켜지 않았으면 아무것도 안 한다.
 * source(경로)·reason(필드 이름) 만 보내고 값·개인정보는 보내지 않는다. 같은 경로는 목록 위치와 관계없이 한 이슈로 묶는다.
 */
export function captureResponseIssue({
  source,
  reason,
}: {
  source: string;
  reason: string;
}): void {
  if (!sentryEnabled) return;

  const path = source.replace(/\[\d+\]/g, "[]");
  Sentry.captureMessage("API 응답 항목 제외", {
    level: "warning",
    tags: { source: path, reason },
    fingerprint: ["response-issue", path, reason],
  });
}
