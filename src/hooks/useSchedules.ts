import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../lib/queryKeys";
import { fetchSchedules, isScheduleEnabled } from "../services/scheduleService";
import type { ScheduleRange } from "../types/schedule";

export function useSchedules(range: ScheduleRange) {
  return useQuery({
    queryKey: queryKeys.schedule.range(range.from, range.to),
    queryFn: () => fetchSchedules(range),
    enabled: isScheduleEnabled(),
    staleTime: 5 * 60 * 1000,
  });
}
