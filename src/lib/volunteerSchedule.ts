/**
 * 봉사 날짜·시간을 동행 `schedule` 글자 하나로 주고받는다.
 * 서버에 봉사 날짜 칸이 없어(#533) 앱이 정한 모양 "2026.12.24 (목) 오후 2:00 ~ 오후 5:00" 으로 보낸다.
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

export function formatVolunteerSchedule(
  date: Date,
  start: VolunteerTime,
  end: VolunteerTime,
) {
  return `${formatVolunteerDate(date)} ${formatVolunteerTime(start)} ~ ${formatVolunteerTime(end)}`;
}

/** 분으로 바꾼 값. 시작·끝 비교에 쓴다. */
export const toMinutes = ({ hour, minute }: VolunteerTime) =>
  hour * 60 + minute;

/** 고를 수 있는 시각: 오전 6시부터 오후 11시까지 30분 간격. */
export const VOLUNTEER_TIME_SLOTS: readonly VolunteerTime[] = Array.from(
  { length: (23 - 6) * 2 + 1 },
  (_, index) => ({ hour: 6 + Math.floor(index / 2), minute: (index % 2) * 30 }),
);

const TIME = "(오전|오후) (\\d{1,2}):(\\d{2})";
const SCHEDULE_PATTERN = new RegExp(
  `^(\\d{4})\\.(\\d{2})\\.(\\d{2}) \\([일월화수목금토]\\) ${TIME}(?: ~ ${TIME})?$`,
);

function toTime(meridiem: string, hour12: string, minute: string) {
  const hourIn12 = Number(hour12);
  if (hourIn12 < 1 || hourIn12 > 12) return null;
  return {
    hour: (hourIn12 % 12) + (meridiem === "오후" ? 12 : 0),
    minute: Number(minute),
  };
}

/** 앱이 쓴 모양이면 날짜·시작·끝 시간으로 읽고, 아니면 null. 끝 시간이 없던 옛 모양은 end 가 null. */
export function parseVolunteerSchedule(
  text: string,
): { date: Date; start: VolunteerTime; end: VolunteerTime | null } | null {
  const match = SCHEDULE_PATTERN.exec(text.trim());
  if (!match) return null;
  const [, year, month, day, m1, h1, min1, m2, h2, min2] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (date.getMonth() !== Number(month) - 1) return null;
  const start = toTime(m1, h1, min1);
  if (!start) return null;
  const end = m2 ? toTime(m2, h2, min2) : null;
  if (m2 && !end) return null;
  return { date, start, end };
}
