/**
 * 교회 일정(교회요람). 홈 "다가오는 일정" 카드·캘린더·일정 상세에서 쓴다.
 * 서버: `GET /api/schedules/upcoming?size=`, `GET /api/schedules?year=&month=` (인증 없음).
 */
export interface ScheduleItem {
  id: string;
  title: string;
  /** 시작일 `YYYY-MM-DD`(한국 시간). */
  startDate: string;
  /** 종료일 `YYYY-MM-DD`. 하루 일정이면 startDate 와 같다. */
  endDate: string;
  /** 종일 일정(서버 00:00:00 ~ 23:59:59). */
  allDay: boolean;
  /** 시작 시각 "오후 2:00". 종일이면 없음. */
  timeLabel?: string;
  /** 끝 시각 "오후 4:00". 종일이거나 시작과 같으면 없음. */
  endTimeLabel?: string;
  /** 부서 이름(예: 청년부). */
  partName?: string;
  /** 일정 내용(여러 줄). */
  description?: string;
  /** 관리자가 고른 일정 색 `#RRGGBB`. */
  color?: string;
}
