import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../lib/queryKeys";
import {
  fetchDawnPrayerDetail,
  fetchHomeDailyPrayer,
  fetchLatestDawnPrayer,
  fetchRecentDawnPrayerIds,
  fetchSundaySermon,
  findDawnPrayerNeighbors,
} from "../services/homeService";
import type { HomeDawnPrayer } from "../types/home";

/** 홈에 들어올 때마다 새로 받는다. */
const ALWAYS_FRESH = { staleTime: 0, refetchOnMount: "always" } as const;

/** 홈 카드. 카드마다 따로 받아, 하나가 늦어도 먼저 온 것부터 보인다. */
export function useHomeCards() {
  const dailyPrayer = useQuery({
    queryKey: queryKeys.home.dailyPrayer(),
    queryFn: () => fetchHomeDailyPrayer(),
    ...ALWAYS_FRESH,
  });
  const dawnPrayer = useQuery({
    queryKey: queryKeys.home.dawnLatest(),
    queryFn: fetchLatestDawnPrayer,
    ...ALWAYS_FRESH,
  });
  const sermon = useQuery({
    queryKey: queryKeys.home.sermon(),
    queryFn: fetchSundaySermon,
    ...ALWAYS_FRESH,
  });
  return {
    dailyPrayer,
    dawnPrayer,
    sermon,
    isRefetching:
      dailyPrayer.isRefetching ||
      dawnPrayer.isRefetching ||
      sermon.isRefetching,
    refetch: () =>
      Promise.all([
        dailyPrayer.refetch(),
        dawnPrayer.refetch(),
        sermon.refetch(),
      ]),
  };
}

/**
 * 말씀요약 하나. id 가 없으면 최근 것.
 * 홈에서 방금 받은 최근 말씀요약이면 본문까지 이미 있으므로 다시 받지 않는다.
 */
export function useDawnPrayerDetail(id?: string) {
  const queryClient = useQueryClient();
  const latest = () =>
    queryClient.getQueryState<HomeDawnPrayer | null>(
      queryKeys.home.dawnLatest(),
    );
  const fromHome = () => {
    const data = latest()?.data;
    return data?.body && data.id === `dawn-${id}` ? data : undefined;
  };
  return useQuery<HomeDawnPrayer | null>({
    queryKey: id ? queryKeys.home.dawnDetail(id) : queryKeys.home.dawnLatest(),
    queryFn: () => (id ? fetchDawnPrayerDetail(id) : fetchLatestDawnPrayer()),
    ...(id
      ? {
          initialData: fromHome,
          initialDataUpdatedAt: () => latest()?.dataUpdatedAt,
        }
      : null),
  });
}

/** 이전·다음 날짜. 최근 목록은 한 번만 받아 날짜를 옮길 때마다 다시 쓴다. */
export function useDawnPrayerNeighbors(id?: string) {
  return useQuery({
    queryKey: queryKeys.home.dawnRecentIds(),
    queryFn: fetchRecentDawnPrayerIds,
    select: (ids) => findDawnPrayerNeighbors(ids, id ?? ""),
  });
}
