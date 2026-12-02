import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../lib/queryKeys";
import {
  applyLifeStudyCohort,
  fetchLifeStudyCohortDetail,
  fetchLifeStudyCourseLessons,
  fetchLifeStudyCourses,
  fetchLifeStudyOverview,
} from "../services/lifeStudyService";
import { fetchMyPageActivityLifeStudies } from "../services/mypageService";
import type { LifeStudyStatus } from "../types/lifeStudy";
import type { LifeStudyAttendRequest } from "../types/lifeStudyApi";

export function useLifeStudyCourses(filter: LifeStudyStatus = "all") {
  return useQuery({
    queryKey: queryKeys.lifeStudy.list(filter),
    queryFn: () => fetchLifeStudyCourses(filter),
  });
}

export function useLifeStudyOverview() {
  return useQuery({
    queryKey: queryKeys.lifeStudy.overview(),
    queryFn: fetchLifeStudyOverview,
  });
}

/** 내 수강(신청 중·수강 중·수료). 마이페이지 수강 내역과 같은 캐시를 쓴다. */
export function useMyLifeStudies() {
  return useQuery({
    queryKey: queryKeys.mypage.lifeStudies(),
    queryFn: fetchMyPageActivityLifeStudies,
  });
}

/**
 * 기수 상세. 내 신청 여부(`applied`)는 관리자가 명단에서 빼면 서버에서 바로 바뀌므로
 * 화면에 들어올 때마다 다시 받는다(staleTime 0).
 */
export function useLifeStudyCohortDetail(cohortId?: string) {
  return useQuery({
    queryKey: queryKeys.lifeStudy.cohortDetail(cohortId ?? ""),
    queryFn: () =>
      cohortId ? fetchLifeStudyCohortDetail(cohortId) : Promise.resolve(null),
    enabled: Boolean(cohortId),
    staleTime: 0,
  });
}

export function useLifeStudyCourseLessons(courseId?: string) {
  return useQuery({
    queryKey: queryKeys.lifeStudy.courseLessons(courseId ?? ""),
    queryFn: () =>
      courseId ? fetchLifeStudyCourseLessons(courseId) : Promise.resolve(null),
    enabled: Boolean(courseId),
  });
}

export function useApplyLifeStudyCohort() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      cohortId,
      input,
    }: {
      cohortId: string | number;
      input: LifeStudyAttendRequest;
    }) => applyLifeStudyCohort(cohortId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.lifeStudy.all });
      queryClient.invalidateQueries({
        queryKey: queryKeys.mypage.lifeStudies(),
      });
    },
  });
}
