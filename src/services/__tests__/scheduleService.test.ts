import { createHttpScheduleDataSource } from "../scheduleHttpDataSource";
import {
  assignScheduleLanes,
  filterSchedulesInRange,
  groupSchedulesByDate,
  mapScheduleList,
  mapScheduleResponse,
  upcomingSchedules,
} from "../scheduleMapper";
import { createMockScheduleDataSource } from "../scheduleMockDataSource";
import {
  fetchMonthSchedules,
  fetchUpcomingSchedules,
  resolveScheduleSource,
} from "../scheduleService";

describe("scheduleMapper (connect-api ScheduleResponse)", () => {
  it("maps an all-day multi-day schedule from the live server shape", () => {
    expect(
      mapScheduleResponse({
        id: 131,
        partId: 5,
        partName: "열린문교회",
        title: "앱 테스트",
        content: "각자 담당한 파트 테스트 시작",
        startAt: "2026-12-07T00:00:00",
        endAt: "2026-12-19T23:59:59",
        color: "#3788D8",
      }),
    ).toEqual({
      id: "131",
      title: "앱 테스트",
      startDate: "2026-12-07",
      endDate: "2026-12-19",
      allDay: true,
      timeLabel: undefined,
      endTimeLabel: undefined,
      partName: "열린문교회",
      description: "각자 담당한 파트 테스트 시작",
      color: "#3788D8",
    });
  });

  it("reads Korean local times as they are, with start and end labels", () => {
    expect(
      mapScheduleResponse({
        id: 1,
        title: "수요 예배",
        startAt: "2026-12-02T19:30:00",
        endAt: "2026-12-02T21:00:00",
      }),
    ).toMatchObject({
      startDate: "2026-12-02",
      allDay: false,
      timeLabel: "오후 7:30",
      endTimeLabel: "오후 9:00",
    });
    expect(
      mapScheduleResponse({
        id: 2,
        title: "새벽기도",
        startAt: "2026-12-02T00:30:00",
        endAt: "2026-12-02T00:30:00",
      }),
    ).toMatchObject({
      allDay: false,
      timeLabel: "오전 12:30",
      endTimeLabel: undefined,
    });
  });

  it("drops a bad color and keeps the date when end is before start", () => {
    expect(
      mapScheduleResponse({
        id: 3,
        title: "행사",
        startAt: "2026-12-10T00:00:00",
        endAt: "2026-12-01T23:59:59",
        color: "blue",
      }),
    ).toMatchObject({ endDate: "2026-12-10", color: undefined });
  });

  it("converts only zoned values to the device time zone", () => {
    const value = "2026-12-04T15:00:00Z";
    const local = new Date(value);
    const pad = (n: number) => String(n).padStart(2, "0");
    expect(
      mapScheduleResponse({ id: 1, title: "기도회", startAt: value })
        ?.startDate,
    ).toBe(
      `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(local.getDate())}`,
    );
  });

  it("drops items without id, title or a valid start and sorts by date, time, title", () => {
    const list = mapScheduleList([
      {
        id: 1,
        title: "저녁 예배",
        startAt: "2026-12-05T19:30:00",
        endAt: "2026-12-05T21:00:00",
      },
      { id: 2, title: "", startAt: "2026-12-05T00:00:00" },
      { id: 3, title: "날짜 없음", startAt: "언젠가" },
      {
        id: 4,
        title: "아침 기도",
        startAt: "2026-12-05T05:30:00",
        endAt: "2026-12-05T06:30:00",
      },
      {
        id: 5,
        title: "종일 행사",
        startAt: "2026-12-05T00:00:00",
        endAt: "2026-12-05T23:59:59",
      },
      {
        id: 6,
        title: "첫 일정",
        startAt: "2026-12-01T00:00:00",
        endAt: "2026-12-01T23:59:59",
      },
    ]);
    expect(list.map((item) => item.id)).toEqual(["6", "5", "4", "1"]);
    expect(mapScheduleList(null)).toEqual([]);
  });

  it("picks the next few items from today, keeping ones still running today", () => {
    const list = mapScheduleList([
      {
        id: 1,
        title: "지난 일정",
        startAt: "2026-11-28T00:00:00",
        endAt: "2026-11-28T23:59:59",
      },
      {
        id: 2,
        title: "진행 중",
        startAt: "2026-11-30T00:00:00",
        endAt: "2026-12-02T23:59:59",
      },
      {
        id: 3,
        title: "다음 주",
        startAt: "2026-12-06T00:00:00",
        endAt: "2026-12-06T23:59:59",
      },
      {
        id: 4,
        title: "오늘 저녁",
        startAt: "2026-12-01T19:30:00",
        endAt: "2026-12-01T21:00:00",
      },
    ]);
    expect(
      upcomingSchedules(list, "2026-12-01", 3).map((item) => item.id),
    ).toEqual(["2", "4", "3"]);
  });

  it("puts multi-day items on every day inside the range", () => {
    const [item] = mapScheduleList([
      {
        id: 1,
        title: "수련회",
        startAt: "2026-12-30T00:00:00",
        endAt: "2027-01-02T23:59:59",
      },
    ]);
    expect(
      Object.keys(
        groupSchedulesByDate([item], { from: "2026-12-01", to: "2026-12-31" }),
      ),
    ).toEqual(["2026-12-30", "2026-12-31"]);
    expect(
      filterSchedulesInRange([item], { from: "2027-01-01", to: "2027-01-07" }),
    ).toHaveLength(1);
  });
});

describe("schedule data sources", () => {
  it("calls the upcoming and monthly endpoints without auth", async () => {
    const request = jest
      .fn()
      .mockResolvedValue([
        { id: 1, title: "예배", startAt: "2026-12-06T00:00:00" },
      ]);
    const source = createHttpScheduleDataSource({ request });

    await expect(source.fetchUpcoming(50)).resolves.toHaveLength(1);
    expect(request).toHaveBeenLastCalledWith(
      "/api/schedules/upcoming?size=20",
      {
        auth: false,
        method: "GET",
      },
    );
    await source.fetchMonth(2026, 12);
    expect(request).toHaveBeenLastCalledWith(
      "/api/schedules?year=2026&month=12",
      {
        auth: false,
        method: "GET",
      },
    );
  });

  it("serves mock items relative to today", async () => {
    const source = createMockScheduleDataSource(() => new Date(2026, 11, 1));
    const upcoming = await source.fetchUpcoming(2);
    expect(upcoming.map((item) => item.title)).toEqual([
      "수요 예배",
      "금요 기도회",
    ]);
    const month = await source.fetchMonth(2026, 12);
    expect(
      month.every(
        (item) =>
          item.endDate >= "2026-12-01" && item.startDate <= "2026-12-31",
      ),
    ).toBe(true);
  });

  it("uses the server unless the env value is mock or off", async () => {
    expect(resolveScheduleSource(undefined)).toBe("http");
    expect(resolveScheduleSource("")).toBe("http");
    expect(resolveScheduleSource("mock")).toBe("mock");
    expect(resolveScheduleSource("off")).toBe("off");
    await expect(fetchUpcomingSchedules(4, "off")).resolves.toEqual([]);
    await expect(fetchMonthSchedules(2026, 12, "off")).resolves.toEqual([]);
  });
});

describe("assignScheduleLanes", () => {
  it("keeps a multi-day schedule on the same lane and reuses free lanes", () => {
    const items = mapScheduleList([
      {
        id: 1,
        title: "앱 테스트",
        startAt: "2026-12-07T00:00:00",
        endAt: "2026-12-19T23:59:59",
      },
      {
        id: 2,
        title: "QA 취합",
        startAt: "2026-12-16T00:00:00",
        endAt: "2026-12-18T23:59:59",
      },
      {
        id: 3,
        title: "설명회",
        startAt: "2026-12-06T00:00:00",
        endAt: "2026-12-06T23:59:59",
      },
      {
        id: 4,
        title: "송년회",
        startAt: "2026-12-20T00:00:00",
        endAt: "2026-12-20T23:59:59",
      },
    ]);
    expect(
      assignScheduleLanes(items, { from: "2026-12-01", to: "2026-12-31" }),
    ).toEqual({
      "3": 0,
      "1": 0,
      "2": 1,
      "4": 0,
    });
  });
});
