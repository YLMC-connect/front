/** 달력 계산(기기 시간대 기준). 날짜는 모두 `YYYY-MM-DD` 문자열 키로 다룬다. */

export const WEEKDAY_LABELS = [
  "일",
  "월",
  "화",
  "수",
  "목",
  "금",
  "토",
] as const;

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** `YYYY-MM-DD`(뒤에 시간이 붙어도 앞 10자만)를 그날 0시 Date 로. 형식이 틀리면 null. */
export function parseDateKey(key: string | null | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(key?.trim() ?? "");
  if (!match) return null;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** 그 주 일요일(달력 첫 칸이 일요일). */
export function startOfWeek(date: Date): Date {
  return addDays(date, -date.getDay());
}

export interface MonthCell {
  key: string;
  day: number;
  weekday: number;
  inMonth: boolean;
}

/** month 는 0~11. 그 달을 덮는 주만큼(4~6주) 일요일부터 칸을 만든다. 이달 날짜가 없는 빈 주는 그리지 않는다. */
export function buildMonthGrid(year: number, month: number): MonthCell[] {
  const firstDay = new Date(year, month, 1);
  const first = startOfWeek(firstDay);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const weeks = Math.ceil((firstDay.getDay() + daysInMonth) / 7);
  return Array.from({ length: weeks * 7 }, (_, index) => {
    const date = addDays(first, index);
    return {
      key: toDateKey(date),
      day: date.getDate(),
      weekday: date.getDay(),
      inMonth: date.getMonth() === month,
    };
  });
}

/** "12.04 (금)" */
export function formatShortDate(key: string): string {
  const date = parseDateKey(key);
  if (!date) return key;
  return `${pad(date.getMonth() + 1)}.${pad(date.getDate())} (${WEEKDAY_LABELS[date.getDay()]})`;
}

/** "12월 4일 금요일" */
export function formatLongDate(key: string): string {
  const date = parseDateKey(key);
  if (!date) return key;
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${WEEKDAY_LABELS[date.getDay()]}요일`;
}

/** start~end 사이 날짜 키(양 끝 포함). 범위가 뒤집혔거나 형식이 틀리면 start 하루만. */
export function eachDateKey(
  startKey: string,
  endKey: string,
  maxDays = 62,
): string[] {
  const start = parseDateKey(startKey);
  const end = parseDateKey(endKey) ?? start;
  if (!start || !end || end < start) return start ? [toDateKey(start)] : [];
  const keys: string[] = [];
  for (
    let cursor = start;
    cursor <= end && keys.length < maxDays;
    cursor = addDays(cursor, 1)
  ) {
    keys.push(toDateKey(cursor));
  }
  return keys;
}

/** from 에서 to 까지 며칠(같은 날 0, 다음 날 1, 지난날은 음수). 형식이 틀리면 null. */
export function daysBetween(fromKey: string, toKey: string): number | null {
  const from = parseDateKey(fromKey);
  const to = parseDateKey(toKey);
  if (!from || !to) return null;
  // 서머타임이 있는 기기에서도 하루가 23·25시간으로 어긋나지 않게 날짜 숫자만으로 센다.
  const utc = (date: Date) =>
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((utc(to) - utc(from)) / 86_400_000);
}

/** "12월 7일(월)" */
export function formatMonthDay(key: string): string {
  const date = parseDateKey(key);
  if (!date) return key;
  return `${date.getMonth() + 1}월 ${date.getDate()}일(${WEEKDAY_LABELS[date.getDay()]})`;
}
