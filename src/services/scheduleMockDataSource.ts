import { addDays, toDateKey } from "../lib/calendar";
import type { ScheduleItem } from "../types/schedule";
import type { ScheduleDataSource } from "./scheduleHttpDataSource";
import { filterSchedulesInRange } from "./scheduleMapper";

type Seed = {
  offset: number;
  title: string;
  days?: number;
  timeLabel?: string;
  place?: string;
  description?: string;
};

/** 오늘 기준 며칠 뒤(음수는 지난 일정). 오늘이 언제든 화면에 고르게 보이도록 둔다. */
const SEEDS: Seed[] = [
  {
    offset: -6,
    title: "추수감사 예배",
    timeLabel: "오전 11:00",
    place: "본당",
  },
  {
    offset: -2,
    title: "구역장 모임",
    timeLabel: "오후 7:30",
    place: "소예배실",
  },
  { offset: 0, title: "수요 예배", timeLabel: "오후 7:30", place: "본당" },
  { offset: 2, title: "금요 기도회", timeLabel: "오후 9:00", place: "본당" },
  {
    offset: 5,
    title: "신임원 모임",
    timeLabel: "오후 1:30",
    place: "비전홀",
    description: "새로 임명된 임원 첫 모임입니다.",
  },
  { offset: 9, title: "성탄 찬양 연습", timeLabel: "오후 2:00", place: "본당" },
  {
    offset: 12,
    title: "교회학교 교육목회 세미나",
    days: 2,
    place: "비전홀",
  },
  {
    offset: 16,
    title: "달란트 시상",
    timeLabel: "오전 11:00",
    place: "교육관",
  },
  {
    offset: 19,
    title: "성탄 감사 예배",
    timeLabel: "오전 11:00",
    place: "본당",
  },
  {
    offset: 26,
    title: "송구영신 예배",
    timeLabel: "오후 11:00",
    place: "본당",
  },
  {
    offset: 33,
    title: "신년 특별 새벽기도회",
    days: 5,
    timeLabel: "오전 5:30",
    place: "본당",
  },
];

/** 개발용 목업. `EXPO_PUBLIC_SCHEDULE_SOURCE=mock` 일 때만 쓰인다. */
export function createMockScheduleDataSource(
  today: () => Date = () => new Date(),
): ScheduleDataSource {
  return {
    async fetchSchedules(range) {
      const base = today();
      const items: ScheduleItem[] = SEEDS.map((seed, index) => {
        const start = addDays(base, seed.offset);
        return {
          id: `mock-${index}`,
          title: seed.title,
          startDate: toDateKey(start),
          endDate: toDateKey(addDays(start, (seed.days ?? 1) - 1)),
          timeLabel: seed.timeLabel,
          place: seed.place,
          description: seed.description,
        };
      });
      return filterSchedulesInRange(items, range);
    },
  };
}

export const mockScheduleDataSource = createMockScheduleDataSource();
