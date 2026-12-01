import { eachDateKey, parseDateKey, toDateKey } from "../lib/calendar";
import type { ScheduleItem, ScheduleKind } from "../types/schedule";
import type { ScheduleResponse } from "../types/scheduleApi";

function readText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function toKind(type: unknown): ScheduleKind {
  return typeof type === "string" && type.toUpperCase() === "BIRTHDAY"
    ? "birthday"
    : "event";
}

/** ISO 날짜시간에 시각이 있으면 "오후 2:00" 처럼. 날짜만 있으면 빈 값. */
function toTimeLabel(
  value: string | undefined,
  allDay: boolean,
): string | undefined {
  if (allDay || !value || !/T\d{2}:\d{2}/.test(value)) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const period = hours < 12 ? "오전" : "오후";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${period} ${hour12}:${minutes}`;
}

/**
 * 시각이 붙은 ISO 값은 기기 시간대로 바꾼 뒤 날짜를 잡는다(시간대가 붙은 값에서
 * 날짜와 시각이 서로 다른 날을 가리키지 않게). 날짜만 있으면 그 날짜 그대로.
 */
function toLocalDate(value: string | undefined): Date | null {
  if (value && /T\d{2}:\d{2}/.test(value)) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      return new Date(date.getFullYear(), date.getMonth(), date.getDate());
    }
  }
  return parseDateKey(value);
}

/** 서버 일정 1건 → 화면 모델. id·제목·시작일이 없으면 버린다. */
export function mapScheduleResponse(
  dto: ScheduleResponse,
): ScheduleItem | null {
  const id = dto.id == null ? undefined : String(dto.id);
  const title = readText(dto.title);
  const startText = readText(dto.startAt);
  const start = toLocalDate(startText);
  if (!id || !title || !start) return null;

  const end = toLocalDate(readText(dto.endAt));
  const startDate = toDateKey(start);
  const endDate = end && end >= start ? toDateKey(end) : startDate;

  return {
    id,
    kind: toKind(dto.type),
    title,
    startDate,
    endDate,
    timeLabel: toTimeLabel(startText, dto.allDay === true),
    place: readText(dto.location),
    description: readText(dto.description),
  };
}

export function mapScheduleList(data: unknown): ScheduleItem[] {
  if (!Array.isArray(data)) return [];
  return sortSchedules(
    data
      .map((item) => mapScheduleResponse((item ?? {}) as ScheduleResponse))
      .filter((item): item is ScheduleItem => item !== null),
  );
}

/** 날짜 → 생일 먼저 → 제목 순. */
export function sortSchedules(items: ScheduleItem[]): ScheduleItem[] {
  return [...items].sort(
    (a, b) =>
      a.startDate.localeCompare(b.startDate) ||
      (a.kind === b.kind ? 0 : a.kind === "birthday" ? -1 : 1) ||
      a.title.localeCompare(b.title, "ko"),
  );
}

/** 여러 날 일정은 걸친 날마다 넣는다. 범위 밖 날짜는 뺀다. */
export function groupSchedulesByDate(
  items: ScheduleItem[],
  range?: { from: string; to: string },
): Record<string, ScheduleItem[]> {
  const byDate: Record<string, ScheduleItem[]> = {};
  for (const item of sortSchedules(items)) {
    for (const key of eachDateKey(item.startDate, item.endDate)) {
      if (range && (key < range.from || key > range.to)) continue;
      (byDate[key] ??= []).push(item);
    }
  }
  return byDate;
}

/** 범위와 하루라도 겹치는 일정만. */
export function filterSchedulesInRange(
  items: ScheduleItem[],
  range: { from: string; to: string },
): ScheduleItem[] {
  return sortSchedules(
    items.filter(
      (item) => item.startDate <= range.to && item.endDate >= range.from,
    ),
  );
}
