import { ApiError } from "./apiClient";

export type ApiErrorMessageMap = Readonly<Record<string, string>>;

const commonMessages: ApiErrorMessageMap = {
  NETWORK_ERROR: "네트워크 연결을 확인해주세요.",
  TIMEOUT: "연결이 느려요. 잠시 후 다시 시도해주세요.",
  INVALID_RESPONSE:
    "서버 응답을 확인할 수 없습니다. 잠시 후 다시 시도해주세요.",
};

export function getApiErrorMessage(
  error: unknown,
  messages: ApiErrorMessageMap,
  fallback: string,
) {
  if (error instanceof ApiError) {
    return messages[error.code] ?? commonMessages[error.code] ?? fallback;
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
}

/** 서버에 닿지 못한 실패(인터넷 끊김·시간 초과)인지. apiClient 가 NETWORK_ERROR·TIMEOUT 으로 감싼다. */
export function isNetworkError(error: unknown) {
  return (
    error instanceof ApiError &&
    (error.code === "NETWORK_ERROR" || error.code === "TIMEOUT")
  );
}
