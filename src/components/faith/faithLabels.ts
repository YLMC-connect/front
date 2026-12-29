import type {
  PrayerOpenRoom,
  PrayerOverviewRoom,
  PrayerPeriod,
  PrayerRequestStatus,
  PrayerWeekday,
} from "../../types/prayer";

export const weekdayLabels: Record<
  PrayerWeekday,
  { short: string; long: string }
> = {
  mon: { short: "월", long: "월요일" },
  tue: { short: "화", long: "화요일" },
  wed: { short: "수", long: "수요일" },
  thu: { short: "목", long: "목요일" },
  fri: { short: "금", long: "금요일" },
  sat: { short: "토", long: "토요일" },
};

export const periodLabels: Record<PrayerPeriod, string> = {
  morning: "오전",
  afternoon: "오후",
};

/** 기도방 이름. 서버 이름이 없으면 "월요일 오전 기도방". */
export function roomTitle(
  room: { title?: string } & Pick<PrayerOpenRoom, "weekday" | "period">,
) {
  return (
    room.title ||
    `${weekdayLabels[room.weekday].long} ${periodLabels[room.period]} 기도방`
  );
}

/** 이번 주 기도 참여율(%). */
export function roomRate(room: PrayerOverviewRoom) {
  return (
    room.participationRate ??
    (room.completedCount && room.memberCount
      ? Math.round((room.completedCount / room.memberCount) * 100)
      : 0)
  );
}

/** 기도제목 상태 배지 색. 내 기도제목 화면과 같은 색을 쓴다. */
export const requestStatusTones: Record<
  PrayerRequestStatus,
  "info" | "warning" | "danger" | "neutral"
> = {
  reviewing: "warning",
  published: "info",
  rejected: "danger",
  answerRequested: "neutral",
  answered: "info",
  hidden: "neutral",
};

export const requestStatusLabels: Record<PrayerRequestStatus, string> = {
  reviewing: "검토중",
  published: "공개중",
  rejected: "반려",
  answerRequested: "응답 요청",
  answered: "응답됨",
  hidden: "숨김",
};
