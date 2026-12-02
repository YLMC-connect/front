import type { ScheduleItem } from "../types/schedule";
import {
  httpScheduleDataSource,
  type ScheduleDataSource,
} from "./scheduleHttpDataSource";
import { mockScheduleDataSource } from "./scheduleMockDataSource";

export type ScheduleSource = "off" | "mock" | "http";

/**
 * 일정 데이터를 어디서 받을지. `.env` 의 `EXPO_PUBLIC_SCHEDULE_SOURCE`
 * - 비우거나 `http`(기본): 서버 교회 일정 API
 * - `mock`: 개발용 목업(화면 확인용)
 * - `off`: 꺼짐 — 홈 카드를 숨기고 캘린더는 준비 중 안내
 */
export function resolveScheduleSource(
  value: string | undefined,
): ScheduleSource {
  return value === "mock" || value === "off" ? value : "http";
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

export async function fetchUpcomingSchedules(
  size: number,
  source: ScheduleSource = getScheduleSource(),
): Promise<ScheduleItem[]> {
  return dataSourceFor(source)?.fetchUpcoming(size) ?? [];
}

export async function fetchMonthSchedules(
  year: number,
  month: number,
  source: ScheduleSource = getScheduleSource(),
): Promise<ScheduleItem[]> {
  return dataSourceFor(source)?.fetchMonth(year, month) ?? [];
}
