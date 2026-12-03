import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { mergeAttendanceResponse } from "../lib/lifeStudyAttendance";
import { queryKeys } from "../lib/queryKeys";
import {
  applyLifeStudyCohort,
  fetchLifeStudyAttendanceRoster,
  fetchLifeStudyClasses,
  fetchLifeStudyCohortDetail,
  fetchLifeStudyCourseLessons,
  fetchLifeStudyCourses,
  fetchLifeStudyOverview,
  fetchManagedLifeStudyCohorts,
  setLifeStudyAttendance,
} from "../services/lifeStudyService";
import { fetchMyPageActivityLifeStudies } from "../services/mypageService";
import type { LifeStudyStatus } from "../types/lifeStudy";
import type {
  LifeStudyAttendanceRosterDto,
  LifeStudyAttendRequest,
} from "../types/lifeStudyApi";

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

/**
 * 내가 팀장인 진행 중 기수. "내 수강" 의 담당 기수 묶음에 쓴다.
 * 관리자가 팀장을 바꾸면 바로 보여야 해서 들어올 때마다 다시 받는다.
 */
export function useManagedLifeStudyCohorts() {
  return useQuery({
    queryKey: queryKeys.lifeStudy.managedCohorts(),
    queryFn: fetchManagedLifeStudyCohorts,
    staleTime: 0,
  });
}

/** 기수 수업일 목록 (출석 관리 권한 필요) */
export function useLifeStudyClasses(cohortId?: string) {
  return useQuery({
    queryKey: queryKeys.lifeStudy.classes(cohortId ?? ""),
    queryFn: () =>
      cohortId ? fetchLifeStudyClasses(cohortId) : Promise.resolve([]),
    enabled: Boolean(cohortId),
    staleTime: 0,
  });
}

/** 수업일 출석부. 다른 기기에서 고쳤을 수 있어 들어올 때마다 다시 받는다. */
export function useLifeStudyAttendanceRoster(classId?: string) {
  return useQuery({
    queryKey: queryKeys.lifeStudy.attendance(classId ?? ""),
    queryFn: () =>
      classId ? fetchLifeStudyAttendanceRoster(classId) : Promise.resolve(null),
    enabled: Boolean(classId),
    staleTime: 0,
  });
}

/** 한 명 출석/취소. 응답(바뀐 출석부)으로 캐시를 바로 바꾼다. */
export function useSetLifeStudyAttendance(classId: string, cohortId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { userId: string; attended: boolean }) =>
      setLifeStudyAttendance(classId, input),
    onSuccess: (roster: LifeStudyAttendanceRosterDto, input) => {
      const currentKey = queryKeys.lifeStudy.attendance(classId);
      // 여러 명을 연달아 저장할 수 있어, 저장한 사람 줄만 응답으로 바꾼다
      queryClient.setQueryData<LifeStudyAttendanceRosterDto>(
        currentKey,
        (current) => mergeAttendanceResponse(current, roster, input.userId),
      );
      // 다른 주차 출석부의 누적 출석 횟수(attendCount)도 바뀌므로 다시 받게 한다
      queryClient.invalidateQueries({
        queryKey: queryKeys.lifeStudy.attendanceAll(),
        predicate: (query) => query.queryKey[2] !== currentKey[2],
      });
      // 수업일 칸의 출석 인원도 바뀐다
      queryClient.invalidateQueries({
        queryKey: queryKeys.lifeStudy.classes(cohortId),
      });
    },
  });
}
