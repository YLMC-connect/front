import { apiClient } from "../lib/apiClient";
import type { ScheduleItem } from "../types/schedule";
import { mapScheduleList } from "./scheduleMapper";

export type ScheduleApiClient = {
  request<T>(
    path: string,
    options?: { auth?: boolean; method?: string },
  ): Promise<T | null>;
};

export interface ScheduleDataSource {
  /** 오늘(한국 시간) 이후에 끝나는 일정을 시작이 빠른 순으로 size 건(1~20). */
  fetchUpcoming(size: number): Promise<ScheduleItem[]>;
  /** 그 달에 하루라도 걸치는 일정 전부. month 는 1~12. */
  fetchMonth(year: number, month: number): Promise<ScheduleItem[]>;
}

/** 교회 일정 API(인증 없음). */
export function createHttpScheduleDataSource(
  client: ScheduleApiClient = apiClient,
): ScheduleDataSource {
  return {
    async fetchUpcoming(size) {
      const safeSize = Math.min(Math.max(Math.round(size), 1), 20);
      const data = await client.request<unknown>(
        `/api/schedules/upcoming?size=${safeSize}`,
        { auth: false, method: "GET" },
      );
      return mapScheduleList(data);
    },
    async fetchMonth(year, month) {
      const data = await client.request<unknown>(
        `/api/schedules?year=${year}&month=${month}`,
        { auth: false, method: "GET" },
      );
      return mapScheduleList(data);
    },
  };
}

export const httpScheduleDataSource = createHttpScheduleDataSource();
