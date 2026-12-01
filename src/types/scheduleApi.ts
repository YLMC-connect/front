/**
 * 교회 일정 API DTO — **제안 계약**(서버 미구현).
 * 백엔드가 확정하면 이 파일과 `scheduleMapper.ts` 만 실제 응답에 맞춘다.
 *
 * GET /api/schedules?from=YYYY-MM-DD&to=YYYY-MM-DD → ScheduleResponse[]
 */
export type ScheduleTypeCode = "EVENT" | "BIRTHDAY";

export interface ScheduleResponse {
  id?: number | string | null;
  type?: ScheduleTypeCode | string | null;
  title?: string | null;
  /** `YYYY-MM-DD` 또는 ISO 날짜시간 */
  startAt?: string | null;
  /** 없으면 startAt 과 같은 날 */
  endAt?: string | null;
  allDay?: boolean | null;
  location?: string | null;
  description?: string | null;
}
