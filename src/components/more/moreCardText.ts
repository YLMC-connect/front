import type { MyPageLifeStudyHistoryDto } from "../../types/mypageApi";
import type { PrayerOverview } from "../../types/prayer";
import { roomRate, roomTitle } from "../faith/faithLabels";
import {
  buildMyLifeStudySections,
  joinParts,
  nextClassInfo,
} from "../life-study/lifeStudyFormat";

const PRAYER_INTRO = "기도방에서 함께 기도해요";
const LIFE_STUDY_INTRO = "말씀으로 배우고 삶으로 자라가요";

function withRest(text: string, count: number) {
  return count > 1 ? `${text} 외 ${count - 1}개` : text;
}

/** 더보기 기도 카드. 참여 중인 방 → 승인 대기 → 소개 순서로 고른다. 참여율은 참여 중인 방이 하나일 때만 보인다. */
export function prayerCardState(overview?: PrayerOverview): {
  line: string;
  rate?: number;
} {
  const rooms = overview?.rooms ?? [];
  const joined = rooms.filter((room) => room.status === "joined");
  if (joined.length > 0) {
    return {
      line: withRest(roomTitle(joined[0]), joined.length),
      rate: joined.length === 1 ? roomRate(joined[0]) : undefined,
    };
  }
  const pending = rooms.filter((room) => room.status === "pending");
  return {
    line:
      pending.length > 0
        ? `${withRest(roomTitle(pending[0]), pending.length)} · 승인 대기 중`
        : PRAYER_INTRO,
  };
}

/** 다음 수업 글. 지난 날짜는 보이지 않는다. */
function upcomingClass(text?: string, today?: Date) {
  const info = nextClassInfo(text, today);
  if (!info) return undefined;
  const hasDate = info.label !== text;
  return hasDate && !info.dday ? undefined : info.label;
}

/** 더보기 삶공부 카드 한 줄. 수강 중 → 신청 중 → 소개 순서로 고른다. */
export function lifeStudyCardLine(
  data?: MyPageLifeStudyHistoryDto,
  today?: Date,
) {
  const sections = buildMyLifeStudySections(data);
  const rowsOf = (key: "ongoing" | "applications") =>
    sections.find((section) => section.key === key)?.rows ?? [];

  const ongoing = rowsOf("ongoing");
  if (ongoing.length > 0) {
    return joinParts([
      withRest(ongoing[0].name, ongoing.length),
      ongoing.length === 1
        ? (upcomingClass(ongoing[0].nextClass, today) ?? "수강 중")
        : "수강 중",
    ]);
  }
  const applications = rowsOf("applications");
  return applications.length > 0
    ? `${withRest(applications[0].name, applications.length)} · 신청 중`
    : LIFE_STUDY_INTRO;
}
