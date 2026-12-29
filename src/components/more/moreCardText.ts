import type { MyPageLifeStudyHistoryDto } from "../../types/mypageApi";
import type { PrayerOverview } from "../../types/prayer";
import { roomRate, roomTitle } from "../faith/faithLabels";
import {
  buildMyLifeStudySections,
  nextClassInfo,
} from "../life-study/lifeStudyFormat";

// 자료를 아직 모를 때(받는 중·실패)만 소개 문구를 쓴다. 신청한 것이 없으면 그렇다고 알린다.
const PRAYER_INTRO = "기도방에서 함께 기도해요";
const LIFE_STUDY_INTRO = "말씀으로 배우고 삶으로 자라가요";
const PRAYER_EMPTY = "아직 참여 중인 기도방이 없어요";
const LIFE_STUDY_EMPTY = "아직 신청한 과정이 없어요";
/** 수료한 과정만 있을 때. "아직 신청한 과정이 없어요"는 사실과 다르다. */
const LIFE_STUDY_IDLE = "지금 수강 중인 과정이 없어요";

function withRest(text: string, count: number) {
  return count > 1 ? `${text} 외 ${count - 1}개` : text;
}

/** 더보기 기도 카드. 참여 중인 방 → 승인 대기 → 없음 순서로 고른다. 참여율은 참여 중인 방이 하나일 때만 보인다. */
export function prayerCardState(overview?: PrayerOverview): {
  line: string;
  rate?: number;
} {
  if (!overview) return { line: PRAYER_INTRO };
  const rooms = overview.rooms;
  const joined = rooms.filter((room) => room.status === "joined");
  if (joined.length > 0) {
    return {
      line: withRest(roomTitle(joined[0]), joined.length),
      rate: joined.length === 1 ? roomRate(joined[0]) : undefined,
    };
  }
  const pending = rooms.filter((room) => room.status === "pending");
  if (pending.length > 0) {
    return {
      line: `${withRest(roomTitle(pending[0]), pending.length)} · 승인 대기 중`,
    };
  }
  // 기도방 목록만 못 받았으면 비어 있어도 "없어요"라고 하지 않는다.
  return { line: overview.roomsFailed ? PRAYER_INTRO : PRAYER_EMPTY };
}

/** 다음 수업 글. 지난 날짜는 보이지 않는다. */
function upcomingClass(text?: string, today?: Date) {
  const info = nextClassInfo(text, today);
  if (!info) return undefined;
  const hasDate = info.label !== text;
  return hasDate && !info.dday ? undefined : info.label;
}

/** 카드에 보일 과정 수. 넘치면 "과정 N개 더 있어요". */
const MAX_COURSES = 2;

export type LifeStudyCardRow = {
  key: string;
  cohort?: string;
  name: string;
  /** 진도율(0~100). 모르면 막대를 그리지 않는다. */
  progress?: number;
  /** "4 / 12주차" 또는 상태 */
  left: string;
  /** "다음 수업 01.02 (토)" 또는 개강일 */
  right?: string;
};

/** 더보기 삶공부 카드. 수강 중인 과정부터, 그다음 신청 중인 과정을 보인다. 없으면 없다고 알린다. */
export function lifeStudyCardState(
  data?: MyPageLifeStudyHistoryDto,
  today?: Date,
): { rows: LifeStudyCardRow[]; line?: string } {
  if (!data) return { rows: [], line: LIFE_STUDY_INTRO };
  const sections = buildMyLifeStudySections(data);
  const rowsOf = (key: "ongoing" | "applications") =>
    sections.find((section) => section.key === key)?.rows ?? [];

  const all: LifeStudyCardRow[] = [
    ...rowsOf("ongoing").map((row) => ({
      key: row.key,
      cohort: row.cohort,
      name: row.name,
      progress: row.progress,
      left: row.week?.replace(/(\d+)\s*\/\s*(\d+)/, "$1 / $2") ?? "수강 중",
      right: upcomingClass(row.nextClass, today),
    })),
    ...rowsOf("applications").map((row) => ({
      key: row.key,
      cohort: row.cohort,
      name: row.name,
      left: "신청 중",
      right: row.start,
    })),
  ];
  if (all.length === 0) {
    const hasCompleted = (data.completed?.length ?? 0) > 0;
    return {
      rows: [],
      line: hasCompleted ? LIFE_STUDY_IDLE : LIFE_STUDY_EMPTY,
    };
  }
  const rest = all.length - MAX_COURSES;
  return {
    rows: all.slice(0, MAX_COURSES),
    line: rest > 0 ? `과정 ${rest}개 더 있어요` : undefined,
  };
}
