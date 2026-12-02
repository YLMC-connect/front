/**
 * 교회 일정 API DTO (connect-api `ScheduleResponse`).
 * `startAt`·`endAt` 은 시간대 없는 한국 시각(`2026-12-05T00:00:00`). 종일은 00:00:00 ~ 23:59:59.
 */
export interface ScheduleResponse {
  id?: number | string | null;
  partId?: number | null;
  partName?: string | null;
  title?: string | null;
  content?: string | null;
  startAt?: string | null;
  endAt?: string | null;
  color?: string | null;
}
