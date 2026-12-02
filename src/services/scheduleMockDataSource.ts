import { theme } from "../constants/theme";
import { addDays, toDateKey } from "../lib/calendar";
import type { ScheduleItem } from "../types/schedule";
import type { ScheduleDataSource } from "./scheduleHttpDataSource";
import { filterSchedulesInRange, upcomingSchedules } from "./scheduleMapper";

type Seed = Omit<ScheduleItem, "id" | "startDate" | "endDate" | "allDay"> & {
  offset: number;
  days?: number;
};

// 서버는 관리자가 고른 #RRGGBB 를 준다. 목업은 테마 차트 색으로 흉내 낸다.
const BLUE = theme.colors.chart1;
const GREEN = theme.colors.chart2;
const PURPLE = theme.colors.chart3;

/** 오늘 기준 며칠 뒤(음수는 지난 일정). */
const SEEDS: Seed[] = [
  {
    offset: -6,
    title: "추수감사 예배",
    timeLabel: "오전 11:00",
    partName: "열린문교회",
    color: BLUE,
  },
  {
    offset: 0,
    title: "수요 예배",
    timeLabel: "오후 7:30",
    endTimeLabel: "오후 9:00",
    partName: "열린문교회",
    color: BLUE,
  },
  {
    offset: 2,
    title: "금요 기도회",
    timeLabel: "오후 9:00",
    partName: "열린문교회",
    color: BLUE,
  },
  {
    offset: 5,
    title: "청년부 임원 모임",
    timeLabel: "오후 1:30",
    partName: "청년부",
    color: GREEN,
    description: "새로 임명된 임원 첫 모임입니다.\n점심 식사 후 모입니다.",
  },
  {
    offset: 9,
    title: "성탄 찬양 연습",
    timeLabel: "오후 2:00",
    partName: "찬양대",
    color: PURPLE,
  },
  {
    offset: 12,
    title: "교회학교 교육목회 세미나",
    days: 2,
    partName: "교육부",
    color: GREEN,
  },
  {
    offset: 19,
    title: "성탄 감사 예배",
    timeLabel: "오전 11:00",
    partName: "열린문교회",
    color: BLUE,
  },
  {
    offset: 26,
    title: "송구영신 예배",
    timeLabel: "오후 11:00",
    partName: "열린문교회",
    color: BLUE,
  },
];

function buildItems(base: Date): ScheduleItem[] {
  return SEEDS.map(({ offset, days, ...seed }, index) => {
    const start = addDays(base, offset);
    return {
      ...seed,
      id: `mock-${index}`,
      startDate: toDateKey(start),
      endDate: toDateKey(addDays(start, (days ?? 1) - 1)),
      allDay: !seed.timeLabel,
    };
  });
}

/** 개발용 목업. `EXPO_PUBLIC_SCHEDULE_SOURCE=mock` 일 때만 쓰인다. */
export function createMockScheduleDataSource(
  today: () => Date = () => new Date(),
): ScheduleDataSource {
  return {
    async fetchUpcoming(size) {
      const base = today();
      return upcomingSchedules(buildItems(base), toDateKey(base), size);
    },
    async fetchMonth(year, month) {
      const first = new Date(year, month - 1, 1);
      const last = new Date(year, month, 0);
      return filterSchedulesInRange(buildItems(today()), {
        from: toDateKey(first),
        to: toDateKey(last),
      });
    },
  };
}

export const mockScheduleDataSource = createMockScheduleDataSource();
