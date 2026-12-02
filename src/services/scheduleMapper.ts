import { eachDateKey, parseDateKey, toDateKey } from "../lib/calendar";
import type { ScheduleItem } from "../types/schedule";
import type { ScheduleResponse } from "../types/scheduleApi";

function readText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

type LocalDateTime = { date: Date; hour?: number; minute?: number };

/**
 * 서버 날짜시간을 한국 시각 그대로 읽는다. 시간대가 없는 값(`2026-12-05T13:30:00`)은
 * 숫자를 그대로 쓰고(기기 시간대로 바꾸지 않는다), `Z`·`+09:00` 이 붙은 값만 기기 시간대로 바꾼다.
 */
function readLocalDateTime(value: string | undefined): LocalDateTime | null {
  if (!value) return null;
  const zoned = /T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/.test(
    value,
  );
  if (zoned) {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return null;
    return {
      date: new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()),
      hour: parsed.getHours(),
      minute: parsed.getMinutes(),
    };
  }
  const date = parseDateKey(value);
  if (!date) return null;
  const time = /T(\d{2}):(\d{2})/.exec(value);
  return time
    ? { date, hour: Number(time[1]), minute: Number(time[2]) }
    : { date };
}

function toTimeLabel(hour: number, minute: number): string {
  const period = hour < 12 ? "오전" : "오후";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${period} ${hour12}:${String(minute).padStart(2, "0")}`;
}

function readColor(value: unknown): string | undefined {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value.trim())
    ? value.trim()
    : undefined;
}

/** 서버 일정 1건 → 화면 모델. id·제목·시작일이 없으면 버린다. */
export function mapScheduleResponse(
  dto: ScheduleResponse,
): ScheduleItem | null {
  const id = dto.id == null ? undefined : String(dto.id);
  const title = readText(dto.title);
  const start = readLocalDateTime(readText(dto.startAt));
  if (!id || !title || !start) return null;

  const rawEnd = readLocalDateTime(readText(dto.endAt));
  const end = rawEnd && rawEnd.date >= start.date ? rawEnd : null;
  const startMinutes = (start.hour ?? 0) * 60 + (start.minute ?? 0);
  const endMinutes = end
    ? (end.hour ?? 23) * 60 + (end.minute ?? 59)
    : 23 * 60 + 59;
  // 서버 규칙: 종일 일정은 00:00:00 ~ 23:59:59. 시각이 아예 없으면 종일로 본다.
  const allDay =
    start.hour == null || (startMinutes === 0 && endMinutes === 23 * 60 + 59);

  const startLabel =
    !allDay && start.hour != null
      ? toTimeLabel(start.hour, start.minute ?? 0)
      : undefined;
  const endLabel =
    !allDay && end?.hour != null
      ? toTimeLabel(end.hour, end.minute ?? 0)
      : undefined;

  return {
    id,
    title,
    startDate: toDateKey(start.date),
    endDate: toDateKey(end?.date ?? start.date),
    allDay,
    timeLabel: startLabel,
    endTimeLabel: endLabel && endLabel !== startLabel ? endLabel : undefined,
    partName: readText(dto.partName),
    description: readText(dto.content),
    color: readColor(dto.color),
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

/** 시각을 비교용 분(0~1439)으로. 종일(시각 없음)은 그날 맨 앞. */
export function timeLabelToMinutes(label: string | undefined): number {
  const match = /(오전|오후) (\d{1,2}):(\d{2})/.exec(label ?? "");
  if (!match) return -1;
  const hour = (Number(match[2]) % 12) + (match[1] === "오후" ? 12 : 0);
  return hour * 60 + Number(match[3]);
}

/** 날짜 → 시각(종일 먼저) → 제목 순. */
export function sortSchedules(items: ScheduleItem[]): ScheduleItem[] {
  return [...items].sort(
    (a, b) =>
      a.startDate.localeCompare(b.startDate) ||
      timeLabelToMinutes(a.timeLabel) - timeLabelToMinutes(b.timeLabel) ||
      a.title.localeCompare(b.title, "ko"),
  );
}

/** 오늘 이후(오늘 진행 중인 여러 날 일정 포함) 일정을 순서대로 앞에서 limit 개. */
export function upcomingSchedules(
  items: ScheduleItem[],
  todayKey: string,
  limit: number,
): ScheduleItem[] {
  return sortSchedules(items.filter((item) => item.endDate >= todayKey)).slice(
    0,
    limit,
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

/**
 * 달력 칸 안 일정 막대의 줄 자리(0부터). 여러 날 일정이 날마다 같은 줄에 놓여 이어진 막대로 보이게 한다.
 * 시작이 빠른 순, 같으면 긴 일정 먼저. 비어 있는 가장 위 줄을 쓴다. 범위 밖 날짜는 보지 않는다.
 */
export function assignScheduleLanes(
  items: ScheduleItem[],
  range: { from: string; to: string },
): Record<string, number> {
  const ordered = [...items]
    .filter((item) => item.endDate >= range.from && item.startDate <= range.to)
    .sort(
      (a, b) =>
        a.startDate.localeCompare(b.startDate) ||
        b.endDate.localeCompare(a.endDate) ||
        timeLabelToMinutes(a.timeLabel) - timeLabelToMinutes(b.timeLabel) ||
        a.title.localeCompare(b.title, "ko"),
    );
  /** 줄마다 마지막으로 차지한 날짜. */
  const laneEnds: string[] = [];
  const lanes: Record<string, number> = {};
  for (const item of ordered) {
    const start = item.startDate < range.from ? range.from : item.startDate;
    let lane = laneEnds.findIndex((end) => end < start);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = item.endDate;
    lanes[item.id] = lane;
  }
  return lanes;
}
