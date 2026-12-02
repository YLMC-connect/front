import { createEventInCalendarAsync } from "expo-calendar/legacy";
import { addDays, parseDateKey } from "../lib/calendar";
import type { ScheduleItem } from "../types/schedule";
import { timeLabelToMinutes } from "./scheduleMapper";

/** 교회 일정 시각은 한국 시각이다. */
const CHURCH_TIME_ZONE = "Asia/Seoul";

/** 그 날짜의 0시(기기 시간대). 종일 일정은 시간대와 상관없이 날짜만 맞으면 된다. */
function localMidnight(dateKey: string): Date {
  const date = parseDateKey(dateKey) ?? new Date();
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** 한국 시각(UTC+9, 일광절약 없음) 기준 그 날짜·분의 순간. 해외 기기에서도 한국 시각으로 저장된다. */
function koreaInstant(dateKey: string, minutes: number): Date {
  const date = parseDateKey(dateKey) ?? new Date();
  return new Date(
    Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      Math.floor(minutes / 60) - 9,
      minutes % 60,
    ),
  );
}

/** 휴대폰 캘린더 새 일정 화면에 넣을 값. 끝 시각이 없으면 1시간짜리로 둔다. */
export function toDeviceCalendarEvent(item: ScheduleItem) {
  const start = timeLabelToMinutes(item.timeLabel);
  const allDay = item.allDay || start < 0;
  if (allDay) {
    return {
      title: item.title,
      notes: item.description,
      allDay: true,
      startDate: localMidnight(item.startDate),
      // 종일 일정 끝은 마지막 날 다음 날 0시(캘린더 앱 규칙).
      endDate: addDays(localMidnight(item.endDate), 1),
      timeZone: CHURCH_TIME_ZONE,
    };
  }
  const end = timeLabelToMinutes(item.endTimeLabel);
  const startDate = koreaInstant(item.startDate, start);
  const endDate =
    end >= 0
      ? koreaInstant(item.endDate, end)
      : new Date(startDate.getTime() + 60 * 60 * 1000);
  return {
    title: item.title,
    notes: item.description,
    allDay: false,
    startDate,
    endDate:
      endDate > startDate
        ? endDate
        : new Date(startDate.getTime() + 60 * 60 * 1000),
    timeZone: CHURCH_TIME_ZONE,
  };
}

/**
 * 휴대폰 기본 "새 일정" 화면을 띄운다(캘린더 읽기 권한을 받지 않는다).
 * iOS 는 saved·canceled·deleted, Android 는 항상 done.
 */
export async function addScheduleToDeviceCalendar(item: ScheduleItem) {
  const result = await createEventInCalendarAsync(toDeviceCalendarEvent(item));
  return result.action;
}
