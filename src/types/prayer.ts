/** 기도방 요일. 일요기도방은 아직 없어 뺀다 (BUG-34 에서 토요일 추가). */
export type PrayerWeekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat";

export type PrayerOverviewRoomStatus = "joined" | "pending";
export type PrayerRequestStatus =
  | "reviewing"
  | "published"
  | "rejected"
  | "answerRequested"
  | "answered"
  | "hidden";
export type PrayerPeriod = "morning" | "afternoon";

export interface PrayerOverviewRoom {
  id: string;
  /** 서버 기도방 이름. mock 행에는 없다. */
  title?: string;
  weekday: PrayerWeekday;
  period: PrayerPeriod;
  memberCount: number;
  completedCount?: number;
  participationRate?: number;
  status: PrayerOverviewRoomStatus;
  /** 승인 대기 행의 참여 신청 ID. 신청 취소에 쓴다. */
  applicationId?: string;
  /** 내 이번 주 완료 여부(`myCompleted`). 서버가 주지 않으면 없다. */
  myCompleted?: boolean;
}

/** 신청 가능한 기도방(`GET /api/prayer/cohorts/open`) 한 줄. */
export interface PrayerOpenRoom {
  id: string;
  title: string;
  weekday: PrayerWeekday;
  period: PrayerPeriod;
  memberCount: number;
  /** 이미 멤버(LEADER/MEMBER)인 방. */
  joined: boolean;
}

export interface PrayerRequestSummary {
  id: string;
  title: string;
  category: string;
  status: PrayerRequestStatus;
  description: string;
}

export interface PrayerOverview {
  rooms: readonly PrayerOverviewRoom[];
  requests: readonly PrayerRequestSummary[];
  /** 기도방(참여·신청) 목록을 못 받았다. 비어 있어도 "없어요"라고 하지 않는다. */
  roomsFailed?: boolean;
  /** 내 기도제목을 못 받았다. */
  requestsFailed?: boolean;
}
