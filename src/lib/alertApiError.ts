import { Alert } from "react-native";
import { getApiErrorMessage, type ApiErrorMessageMap } from "./apiErrorMessage";

/** 요청이 실패했을 때 띄우는 알림. 서버 문구 대신 코드별 앱 문구(없으면 fallback)를 쓴다. */
export function alertApiError(
  title: string,
  error: unknown,
  messages: ApiErrorMessageMap,
  fallback: string,
) {
  Alert.alert(title, getApiErrorMessage(error, messages, fallback));
}
