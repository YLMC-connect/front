import {
  type InfiniteData,
  type QueryKey,
  onlineManager,
  useQueryClient,
} from "@tanstack/react-query";

/**
 * 이어 받는 목록의 당겨서 새로고침. 받아 둔 쪽을 모두 다시 받지 않고 첫 쪽만 받는다
 * (맨 위에서 당기므로 나머지는 내리면 이어 받는다). 실패하면 보던 쪽을 되돌린다.
 */
export function useFirstPageRefresh(
  queryKey: QueryKey,
  refetch: () => Promise<{ isError: boolean }>,
) {
  const queryClient = useQueryClient();
  return async () => {
    const previous =
      queryClient.getQueryData<InfiniteData<unknown, unknown>>(queryKey);
    // 연결이 없으면 새로 받지 못하니 받아 둔 쪽을 그대로 둔다.
    if (!previous || previous.pages.length < 2 || !onlineManager.isOnline()) {
      return refetch();
    }
    queryClient.setQueryData<InfiniteData<unknown, unknown>>(queryKey, {
      pages: previous.pages.slice(0, 1),
      pageParams: previous.pageParams.slice(0, 1),
    });
    const result = await refetch();
    if (result.isError) {
      queryClient.setQueryData(queryKey, previous, { updatedAt: 0 });
    }
    return result;
  };
}
