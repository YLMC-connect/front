/**
 * 작성 시각을 "방금 전 · N분 전 · N시간 전 · N일 전 · YYYY.M.D" 로 바꾼다.
 * 화면을 그릴 때마다 부른다. 응답을 읽을 때 문구로 굳혀 캐시에 넣으면 다음 날에도 "3분 전" 으로 보이기 때문이다.
 * 읽을 수 없는 값은 그대로 돌려준다. 기기 시계가 서버보다 늦어 미래 시각이 되면 "방금 전".
 */
export function formatRelativeTime(
  createdAt: string,
  now: Date = new Date(),
): string {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return createdAt;
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return "방금 전";
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}일 전`;
  return `${date.getFullYear()}.${date.getMonth() + 1}.${date.getDate()}`;
}
