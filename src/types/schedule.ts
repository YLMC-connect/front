/**
 * 교회 일정(홈 "다가오는 일정" 카드와 캘린더 화면).
 * 서버 API 가 아직 없어 화면은 목업 데이터 소스로 먼저 그린다.
 * 서버 계약이 확정되면 `scheduleApi.ts`(DTO)와 매퍼만 맞추면 된다.
 */
export type ScheduleKind = "event" | "birthday";

export interface ScheduleItem {
  id: string;
  kind: ScheduleKind;
  title: string;
  /** 시작일 `YYYY-MM-DD`(기기 시간대 기준 날짜). */
  startDate: string;
  /** 종료일 `YYYY-MM-DD`. 하루 일정이면 startDate 와 같다. */
  endDate: string;
  /** 시간이 있는 일정이면 "오후 2:00" 처럼 보일 글자, 종일이면 빈 값. */
  timeLabel?: string;
  place?: string;
  description?: string;
}

/** 조회 범위(양 끝 포함), `YYYY-MM-DD`. */
export interface ScheduleRange {
  from: string;
  to: string;
}
