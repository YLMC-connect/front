import { apiClient } from "../lib/apiClient";
import type { ScheduleItem, ScheduleRange } from "../types/schedule";
import { mapScheduleList } from "./scheduleMapper";

export type ScheduleApiClient = {
  request<T>(path: string, options?: { auth?: boolean }): Promise<T | null>;
};

export interface ScheduleDataSource {
  fetchSchedules(range: ScheduleRange): Promise<ScheduleItem[]>;
}

/**
 * 제안 계약 `GET /api/schedules?from=&to=`(서버 미구현).
 * 서버 경로·응답이 정해지면 여기와 `scheduleMapper.ts` 만 고친다.
 */
export function createHttpScheduleDataSource(
  client: ScheduleApiClient = apiClient,
): ScheduleDataSource {
  return {
    async fetchSchedules({ from, to }) {
      const query = `from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
      const data = await client.request<unknown>(`/api/schedules?${query}`);
      return mapScheduleList(data);
    },
  };
}

export const httpScheduleDataSource = createHttpScheduleDataSource();
