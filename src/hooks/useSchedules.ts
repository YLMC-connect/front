import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../lib/queryKeys";
import {
  fetchMonthSchedules,
  fetchUpcomingSchedules,
  isScheduleEnabled,
} from "../services/scheduleService";

const STALE_MS = 5 * 60 * 1000;

/** 홈 "다가오는 일정". */
export function useUpcomingSchedules(size: number) {
  return useQuery({
    queryKey: queryKeys.schedule.upcoming(size),
    queryFn: () => fetchUpcomingSchedules(size),
    enabled: isScheduleEnabled(),
    staleTime: STALE_MS,
  });
}

/** 캘린더·일정 상세. month 는 1~12. */
export function useMonthSchedules(year: number, month: number) {
  return useQuery({
    queryKey: queryKeys.schedule.month(year, month),
    queryFn: () => fetchMonthSchedules(year, month),
    enabled: isScheduleEnabled(),
    staleTime: STALE_MS,
  });
}
