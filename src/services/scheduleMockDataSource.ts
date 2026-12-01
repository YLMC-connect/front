import { addDays, startOfWeek, toDateKey } from "../lib/calendar";
import type { ScheduleItem, ScheduleKind } from "../types/schedule";
import type { ScheduleDataSource } from "./scheduleHttpDataSource";
import { filterSchedulesInRange } from "./scheduleMapper";

type Seed = {
  offset: number;
  kind: ScheduleKind;
  title: string;
  days?: number;
  timeLabel?: string;
  place?: string;
};

/** 이번 주 일요일 기준 며칠 뒤. 오늘이 언제든 이번 주·다음 주·다음 달에 고르게 보이도록 둔다. */
const SEEDS: Seed[] = [
  { offset: 2, kind: "birthday", title: "진서연" },
  { offset: 5, kind: "birthday", title: "신유민" },
  { offset: 5, kind: "birthday", title: "채평강" },
  { offset: 7, kind: "birthday", title: "김은서" },
  {
    offset: 7,
    kind: "event",
    title: "신임원 모임",
    timeLabel: "오후 1:30",
    place: "비전홀",
  },
  {
    offset: 10,
    kind: "event",
    title: "구역장 기도회",
    timeLabel: "오후 8:00",
    place: "본당",
  },
  {
    offset: 14,
    kind: "event",
    title: "달란트 시상",
    timeLabel: "오전 11:00",
    place: "본당",
  },
  { offset: 16, kind: "birthday", title: "김신자" },
  { offset: 18, kind: "birthday", title: "박도담" },
  { offset: 21, kind: "event", title: "싹다온데이", place: "교육관" },
  {
    offset: 21,
    kind: "event",
    title: "교회학교 교육목회 세미나",
    days: 2,
    place: "비전홀",
  },
  { offset: 25, kind: "birthday", title: "이현희" },
  { offset: 30, kind: "birthday", title: "김은경" },
  {
    offset: 35,
    kind: "event",
    title: "송구영신 예배",
    timeLabel: "오후 11:00",
    place: "본당",
  },
  { offset: -5, kind: "event", title: "추수감사 예배", place: "본당" },
  { offset: -12, kind: "birthday", title: "이지윤" },
];

/** 개발용 목업. `EXPO_PUBLIC_SCHEDULE_SOURCE=mock` 일 때만 쓰인다. */
export function createMockScheduleDataSource(
  today: () => Date = () => new Date(),
): ScheduleDataSource {
  return {
    async fetchSchedules(range) {
      const base = startOfWeek(today());
      const items: ScheduleItem[] = SEEDS.map((seed, index) => {
        const start = addDays(base, seed.offset);
        return {
          id: `mock-${index}`,
          kind: seed.kind,
          title: seed.title,
          startDate: toDateKey(start),
          endDate: toDateKey(addDays(start, (seed.days ?? 1) - 1)),
          timeLabel: seed.timeLabel,
          place: seed.place,
        };
      });
      return filterSchedulesInRange(items, range);
    },
  };
}

export const mockScheduleDataSource = createMockScheduleDataSource();
