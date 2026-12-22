import { ApiError } from "./apiClient";

type QueryLike = { isError: boolean; data: unknown; error: unknown };

/** 글이 지워졌거나 볼 권한이 없어졌다는 답. 전에 받아 둔 내용을 계속 보이면 안 된다. */
function isGone(error: unknown) {
  return (
    error instanceof ApiError &&
    (error.status === 403 || error.status === 404 || error.status === 410)
  );
}

/**
 * 화면 전체를 오류로 바꿔야 하는지. 새로고침이나 다음 쪽 받기만 실패했으면 이미 받은 내용을 그대로 보인다.
 * `isError` 만 보면 보던 목록이 통째로 사라진다.
 */
export function isQueryFailed({ isError, data, error }: QueryLike) {
  return isError && (data === undefined || isGone(error));
}

/**
 * 처음 받는 중에 인터넷이 끊겨 멈춰 있는지. react-query 는 오프라인이면 요청을 멈추고 `isPending` 으로 두므로,
 * 이때는 로딩이나 "없어요" 대신 연결을 확인하라고 알린다. 다시 연결되면 저절로 이어 받는다.
 */
export function isQueryOffline({
  isPending,
  fetchStatus,
}: {
  isPending: boolean;
  fetchStatus: string;
}) {
  return isPending && fetchStatus === "paused";
}
