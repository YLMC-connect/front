import type { ScheduleItem, ScheduleRange } from "../types/schedule";
import {
  httpScheduleDataSource,
  type ScheduleDataSource,
} from "./scheduleHttpDataSource";
import { mockScheduleDataSource } from "./scheduleMockDataSource";

export type ScheduleSource = "off" | "mock" | "http";

/**
 * 일정 데이터를 어디서 받을지. `.env` 의 `EXPO_PUBLIC_SCHEDULE_SOURCE`
 * - `http`: 서버(`GET /api/schedules`) — 백엔드가 생기면 이 값으로 바꾸면 끝
 * - `mock`: 개발용 목업(화면 확인용)
 * - 그 밖(기본): 꺼짐 — 홈 카드를 숨기고 캘린더는 준비 중 안내
 */
export function resolveScheduleSource(
  value: string | undefined,
): ScheduleSource {
  return value === "http" || value === "mock" ? value : "off";
}

export function getScheduleSource(): ScheduleSource {
  return resolveScheduleSource(process.env.EXPO_PUBLIC_SCHEDULE_SOURCE);
}

export function isScheduleEnabled() {
  return getScheduleSource() !== "off";
}

function dataSourceFor(source: ScheduleSource): ScheduleDataSource | null {
  if (source === "http") return httpScheduleDataSource;
  if (source === "mock") return mockScheduleDataSource;
  return null;
}

export async function fetchSchedules(
  range: ScheduleRange,
  source: ScheduleSource = getScheduleSource(),
): Promise<ScheduleItem[]> {
  const dataSource = dataSourceFor(source);
  if (!dataSource) return [];
  return dataSource.fetchSchedules(range);
}
