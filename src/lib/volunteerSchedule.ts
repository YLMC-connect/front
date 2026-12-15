/**
 * 봉사 날짜·시간을 동행 `schedule` 글자 하나로 주고받는다.
 * 서버에 봉사 날짜 칸이 없어(#533) 앱이 정한 모양 "2026.12.24 (목) 오후 2:00" 으로 보낸다.
 * 이 모양이면 수정할 때 다시 날짜·시간으로 읽는다. 다른 모양(관리자가 쓴 글자)은 읽지 않고 그대로 보인다.
 */

export interface VolunteerTime {
  /** 0~23 */
  hour: number;
  /** 0 또는 30 */
  minute: number;
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;

const pad = (value: number) => String(value).padStart(2, "0");

/** 24시간 시각을 "오후 2:00" 처럼 쓴다. */
export function formatVolunteerTime({ hour, minute }: VolunteerTime) {
  const meridiem = hour < 12 ? "오전" : "오후";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${meridiem} ${hour12}:${pad(minute)}`;
}

/** 날짜를 "2026.12.24 (목)" 처럼 쓴다. */
export function formatVolunteerDate(date: Date) {
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())} (${WEEKDAYS[date.getDay()]})`;
}

export function formatVolunteerSchedule(date: Date, time: VolunteerTime) {
  return `${formatVolunteerDate(date)} ${formatVolunteerTime(time)}`;
}

const SCHEDULE_PATTERN =
  /^(\d{4})\.(\d{2})\.(\d{2}) \([일월화수목금토]\) (오전|오후) (\d{1,2}):(\d{2})$/;

/** 앱이 쓴 모양이면 날짜·시간으로 읽고, 아니면 null. */
export function parseVolunteerSchedule(
  text: string,
): { date: Date; time: VolunteerTime } | null {
  const match = SCHEDULE_PATTERN.exec(text.trim());
  if (!match) return null;
  const [, year, month, day, meridiem, hour12, minute] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (date.getMonth() !== Number(month) - 1) return null;
  const hourIn12 = Number(hour12);
  if (hourIn12 < 1 || hourIn12 > 12) return null;
  const hour = (hourIn12 % 12) + (meridiem === "오후" ? 12 : 0);
  return { date, time: { hour, minute: Number(minute) } };
}
