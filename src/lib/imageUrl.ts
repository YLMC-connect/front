import { readApiUrl } from "./apiClient";

/**
 * 서버가 주는 사진 주소(`/images/share/…` 처럼 앞부분 없는 경로)를 API 주소 기준 전체 주소로 바꾼다.
 * 서버는 모든 응답에서 사진을 이 경로로 주기로 했으니, 사진을 그리는 매퍼는 모두 이 함수를 거친다.
 * 이미 전체 주소이거나 기기 안 파일(file:·content:·data:)이면 그대로 둔다.
 */
export function resolveImageUrl(raw: string): string {
  if (/^(https?:|file:|content:|data:)/.test(raw)) return raw;
  const apiUrl = readApiUrl();
  if (apiUrl) {
    const base = apiUrl.replace(/\/+$/, "");
    return raw.startsWith("/") ? `${base}${raw}` : `${base}/${raw}`;
  }
  return raw;
}
