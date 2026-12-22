import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useMemo } from "react";
import { queryKeys } from "../lib/queryKeys";
import {
  cancelPrayerApplication,
  cancelPrayerCohortCompletion,
  completePrayerCohort,
  createPrayerApplication,
  createPrayerTopicRequest,
  fetchMyPrayerHistory,
  fetchMyPrayerTopics,
  fetchPrayerCohortStatus,
  fetchPrayerTopicBoard,
  fetchPrayerAnswerPage,
  fetchPrayerCategories,
  fetchPrayerOpenCohorts,
  fetchPrayerOverview,
  requestPrayerTopicAnswer,
} from "../services/prayerService";
import type {
  PrayerAnswerRequest,
  PrayerApplicationCreateRequest,
  PrayerTopicWriteRequest,
} from "../types/prayerApi";

import { useFirstPageRefresh } from "./useFirstPageRefresh";

/** 응답완료 기도제목 전체(최신순). 서버 커서(lastId)로 이어 받는다. `enabled` 가 false 면 받지 않는다(응답 탭을 열 때만). */
export function usePrayerAnswers({
  enabled = true,
}: { enabled?: boolean } = {}) {
  const query = useInfiniteQuery({
    enabled,
    queryKey: queryKeys.prayer.answers(),
    queryFn: ({ pageParam }) => fetchPrayerAnswerPage({ lastId: pageParam }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasNext && lastPage.nextCursor != null
        ? lastPage.nextCursor
        : undefined,
  });
  const items = useMemo(
    () => query.data?.pages.flatMap((page) => page.content) ?? [],
    [query.data],
  );
  const refresh = useFirstPageRefresh(
    queryKeys.prayer.answers(),
    query.refetch,
  );
  return { ...query, items, refresh };
}

export function usePrayerOverview() {
  return useQuery({
    queryKey: queryKeys.prayer.overview(),
    queryFn: fetchPrayerOverview,
  });
}

/** 신청 가능한 기도방. 기도 탭 '기도방 신청' 세그먼트를 볼 때만 받는다. */
export function usePrayerOpenCohorts({ enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.prayer.openCohorts(),
    queryFn: fetchPrayerOpenCohorts,
    enabled,
  });
}

/** 기도 완료 / 완료 취소 토글 mutation */
export function useTogglePrayerCompletion(cohortId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (currentlyCompleted: boolean) => {
      if (currentlyCompleted) {
        return await cancelPrayerCohortCompletion(cohortId);
      }
      return await completePrayerCohort(cohortId);
    },
    onSuccess: (updatedStatus) => {
      queryClient.setQueryData(
        queryKeys.prayer.cohortStatus(cohortId),
        updatedStatus,
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.prayer.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.home.all });
    },
  });
}

/** 기도방 참여 신청 mutation */
export function useCreatePrayerApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: PrayerApplicationCreateRequest) =>
      createPrayerApplication(input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.prayer.myApplications(),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.prayer.all });
    },
  });
}

/** 승인 대기 참여 신청 취소 mutation */
export function useCancelPrayerApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (applicationId: string) =>
      cancelPrayerApplication(applicationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.prayer.all });
    },
  });
}

/** 기도방 이번 주 현황(완료·미완료 명단, 내 완료 여부). id 가 없으면 받지 않는다. */
export function usePrayerCohortStatus(cohortId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.prayer.cohortStatus(cohortId ?? ""),
    queryFn: () => fetchPrayerCohortStatus(cohortId ?? ""),
    enabled: Boolean(cohortId),
  });
}

/** 기도제목 게시판(긴급·진행 중). */
export function usePrayerTopicBoard() {
  return useQuery({
    queryKey: queryKeys.prayer.topicBoard(),
    queryFn: fetchPrayerTopicBoard,
  });
}

/** 내가 올린 기도제목(모든 상태). */
export function useMyPrayerTopics() {
  return useQuery({
    queryKey: queryKeys.prayer.myTopics(),
    queryFn: fetchMyPrayerTopics,
  });
}

/** 내 중보기도 활동 이력 (현재 + 지난 활동) */
export function useMyPrayerHistory() {
  return useQuery({
    queryKey: queryKeys.prayer.myHistory(),
    queryFn: fetchMyPrayerHistory,
  });
}

/** 기도제목 작성 mutation (백엔드 실제 DTO) */
export function useCreatePrayerTopicApi() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: PrayerTopicWriteRequest) =>
      createPrayerTopicRequest(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.prayer.myTopics() });
      queryClient.invalidateQueries({
        queryKey: queryKeys.prayer.topicBoard(),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.prayer.all });
    },
  });
}

/** 기도 카테고리 목록 쿼리 */
export function usePrayerCategories() {
  return useQuery({
    queryKey: queryKeys.prayer.categories(),
    queryFn: fetchPrayerCategories,
    staleTime: 1000 * 60 * 10,
  });
}

/** 기도 응답완료 요청 mutation */
export function useRequestPrayerTopicAnswer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      topicId,
      input,
    }: {
      topicId: string;
      input: PrayerAnswerRequest;
    }) => requestPrayerTopicAnswer(topicId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.prayer.myTopics() });
      queryClient.invalidateQueries({
        queryKey: queryKeys.prayer.topicBoard(),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.prayer.all });
    },
  });
}
