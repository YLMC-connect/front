import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useMemo } from "react";
import { queryKeys } from "../lib/queryKeys";
import {
  createMarketPost,
  createMarketComment,
  deleteMarketComment,
  deleteMarketPost,
  fetchMarketCategories,
  fetchMarketDetail,
  fetchMarketOverviewPage,
  fetchMyMarketOverviewPage,
  type MarketOverviewPage,
  updateMarketComment,
  updateMarketPost,
  updateMarketStatus,
} from "../services/marketService";
import type {
  MarketCategoryCode,
  MarketDetail,
  MarketInput,
  MarketStatus,
  MarketUpdateInput,
} from "../types/market";
import { useFirstPageRefresh } from "./useFirstPageRefresh";
import { invalidateMyActivity } from "./useMyPageActivity";

/** 서버가 정한 나눔 카테고리 목록(노출 순서). 자주 바뀌지 않아 10분 동안 다시 받지 않는다. */
export function useMarketCategories() {
  return useQuery({
    queryKey: queryKeys.market.categories(),
    queryFn: fetchMarketCategories,
    staleTime: 10 * 60 * 1000,
  });
}

export function useMarketOverview(
  category?: MarketCategoryCode,
  keyword?: string,
) {
  // 카테고리·검색어는 서버에서 거른다. 조건마다 목록 캐시를 따로 둔다
  const queryKey = [
    ...queryKeys.market.overview(),
    category ?? "all",
    ...(keyword ? [keyword] : []),
  ];
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) =>
      fetchMarketOverviewPage({ lastId: pageParam, category, keyword }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasNext && lastPage.nextCursor != null
        ? lastPage.nextCursor
        : undefined,
  });

  const allItems = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  );

  const refresh = useFirstPageRefresh(queryKey, query.refetch);

  return {
    ...query,
    refresh,
    data: query.data ? { items: allItems } : undefined,
  };
}

export function useMyMarketOverview(
  category?: MarketCategoryCode,
  enabled = true,
) {
  const query = useInfiniteQuery({
    queryKey: queryKeys.market.mine(category ?? "all"),
    queryFn: ({ pageParam }) =>
      fetchMyMarketOverviewPage({ lastId: pageParam, category }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasNext && lastPage.nextCursor != null
        ? lastPage.nextCursor
        : undefined,
    enabled,
  });

  const allItems = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  );

  const refresh = useFirstPageRefresh(
    queryKeys.market.mine(category ?? "all"),
    query.refetch,
  );

  return {
    ...query,
    refresh,
    data: query.data ? { items: allItems } : undefined,
  };
}

export function useCreateMarketPost() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: MarketInput) => createMarketPost(input),
    onSuccess: (detail) => {
      queryClient.setQueryData<MarketDetail>(
        queryKeys.market.detail(detail.id),
        detail,
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.market.overview() });
      queryClient.invalidateQueries({ queryKey: queryKeys.market.mine() });
      void invalidateMyActivity(queryClient);
    },
  });
}

export function useUpdateMarketPost(marketId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: Omit<MarketUpdateInput, "marketId">) =>
      updateMarketPost({ ...input, marketId }),
    onSuccess: (detail) => {
      queryClient.setQueryData<MarketDetail>(
        queryKeys.market.detail(marketId),
        detail,
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.market.overview() });
      queryClient.invalidateQueries({ queryKey: queryKeys.market.mine() });
      void invalidateMyActivity(queryClient);
    },
  });
}

export function useUpdateMarketStatus(marketId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (status: MarketStatus) =>
      updateMarketStatus({ marketId, status }),
    onSuccess: (_, status) => {
      queryClient.setQueryData<MarketDetail>(
        queryKeys.market.detail(marketId),
        (detail) => (detail ? { ...detail, status } : detail),
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.market.overview() });
      queryClient.invalidateQueries({ queryKey: queryKeys.market.mine() });
      void invalidateMyActivity(queryClient);
    },
  });
}

/**
 * 댓글을 바꾼 뒤 상세를 다시 받는다. 대댓글이 붙는 자리, 지운 최상위 댓글을
 * 남길지(대댓글이 있으면 '삭제된 댓글')는 서버가 정해 캐시를 손으로 고치지 않는다.
 */
function useRefetchMarketComments(marketId: string) {
  const queryClient = useQueryClient();
  return () => {
    void invalidateMyActivity(queryClient);
    return queryClient.invalidateQueries({
      queryKey: queryKeys.market.detail(marketId),
    });
  };
}

export function useUpdateMarketComment(marketId: string) {
  const refetch = useRefetchMarketComments(marketId);

  return useMutation({
    mutationFn: ({
      commentId,
      content,
    }: {
      commentId: string;
      content: string;
    }) => updateMarketComment({ marketId, commentId, content }),
    onSuccess: refetch,
  });
}

export function useDeleteMarketComment(marketId: string) {
  const refetch = useRefetchMarketComments(marketId);

  return useMutation({
    mutationFn: (commentId: string) =>
      deleteMarketComment({ marketId, commentId }),
    onSuccess: refetch,
  });
}

export function useMarketDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.market.detail(id),
    queryFn: () => fetchMarketDetail(id),
    enabled: Boolean(id),
  });
}

export function useDeleteMarketPost(marketId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => deleteMarketPost({ marketId }),
    onSuccess: () => {
      queryClient.setQueriesData<InfiniteData<MarketOverviewPage>>(
        { queryKey: queryKeys.market.overview() },
        (overview) =>
          overview
            ? {
                ...overview,
                pages: overview.pages.map((page) => ({
                  ...page,
                  items: page.items.filter(({ id }) => id !== marketId),
                })),
              }
            : overview,
      );
      queryClient.removeQueries({
        queryKey: queryKeys.market.detail(marketId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.market.mine() });
      void invalidateMyActivity(queryClient);
    },
  });
}

export function useCreateMarketComment(marketId: string) {
  const refetch = useRefetchMarketComments(marketId);

  return useMutation({
    mutationFn: ({
      content,
      parentId,
    }: {
      content: string;
      parentId?: string;
    }) =>
      createMarketComment({
        marketId,
        content,
        ...(parentId ? { parentId } : {}),
      }),
    onSuccess: refetch,
  });
}
