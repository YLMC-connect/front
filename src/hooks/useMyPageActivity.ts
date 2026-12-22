import {
  type QueryClient,
  type QueryKey,
  useInfiniteQuery,
} from "@tanstack/react-query";
import { useMemo } from "react";
import { queryKeys } from "../lib/queryKeys";
import {
  fetchMyPageActivityComments,
  fetchMyPageActivityGroups,
  fetchMyPageActivityPosts,
} from "../services/mypageService";
import type { MyPageActivityList } from "../types/mypage";
import type { MyPageActivityPageQuery } from "../types/mypageApi";

import { useFirstPageRefresh } from "./useFirstPageRefresh";

/** 첫 쪽이 화면보다 짧으면 스크롤이 없어 다음 쪽을 받지 못하므로 넉넉히 받는다. */
const PAGE_SIZE = 20;

function useActivityList<T extends { id: string }>(
  queryKey: QueryKey,
  fetchPage: (query: MyPageActivityPageQuery) => Promise<MyPageActivityList<T>>,
) {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage({ page: pageParam, size: PAGE_SIZE }),
    // 요청 page 는 0부터다.
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) =>
      lastPage.hasNext ? pages.length : undefined,
  });

  const data = useMemo(() => {
    if (!query.data) return undefined;
    // 쪽 번호로 이어 받아, 그사이 글이 늘면 같은 글이 두 쪽에 걸칠 수 있다.
    const items = new Map<string, T>();
    for (const page of query.data.pages) {
      for (const item of page.items) {
        if (!items.has(item.id)) items.set(item.id, item);
      }
    }
    const pages = query.data.pages;
    return {
      items: [...items.values()],
      total: pages[pages.length - 1]?.totalElements ?? 0,
    };
  }, [query.data]);

  const refresh = useFirstPageRefresh(queryKey, query.refetch);
  return { ...query, data, refresh };
}

/** 마이페이지 활동 내역: 내가 쓴 나눔 글. */
export function useMyActivityPosts() {
  return useActivityList(queryKeys.mypage.activityList("posts"), (query) =>
    fetchMyPageActivityPosts(query),
  );
}

/** 마이페이지 활동 내역: 내가 쓴 댓글. */
export function useMyActivityComments() {
  return useActivityList(queryKeys.mypage.activityList("comments"), (query) =>
    fetchMyPageActivityComments(query),
  );
}

/** 마이페이지 활동 내역: 내가 참여한 소모임·봉사. */
export function useMyActivityGroups() {
  return useActivityList(queryKeys.mypage.activityList("groups"), (query) =>
    fetchMyPageActivityGroups(query),
  );
}

/** 글·댓글·소모임을 바꾼 뒤 활동 내역도 새로 받게 한다. */
export function invalidateMyActivity(queryClient: QueryClient) {
  return queryClient.invalidateQueries({
    queryKey: queryKeys.mypage.activity(),
  });
}
