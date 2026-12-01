import { createHttpScheduleDataSource } from "../scheduleHttpDataSource";
import {
  filterSchedulesInRange,
  groupSchedulesByDate,
  mapScheduleList,
  mapScheduleResponse,
  upcomingSchedules,
} from "../scheduleMapper";
import { createMockScheduleDataSource } from "../scheduleMockDataSource";
import { fetchSchedules, resolveScheduleSource } from "../scheduleService";

describe("scheduleMapper", () => {
  it("maps the proposed server item to a church schedule item", () => {
    expect(
      mapScheduleResponse({
        id: 7,
        title: " 신임원 모임 ",
        startAt: "2026-12-13T13:30:00",
        endAt: null,
        location: "비전홀",
      }),
    ).toEqual({
      id: "7",
      title: "신임원 모임",
      startDate: "2026-12-13",
      endDate: "2026-12-13",
      timeLabel: "오후 1:30",
      place: "비전홀",
      description: undefined,
    });
  });

  it("has no time label for all-day items", () => {
    expect(
      mapScheduleResponse({
        id: 1,
        title: "예배",
        startAt: "2026-12-01T10:00:00",
        allDay: true,
      })?.timeLabel,
    ).toBeUndefined();
    expect(
      mapScheduleResponse({ id: 2, title: "세미나", startAt: "2026-12-01" })
        ?.timeLabel,
    ).toBeUndefined();
  });

  it("takes the date from the same local time as the time label for zoned values", () => {
    const value = "2026-12-04T15:00:00Z";
    const local = new Date(value);
    const item = mapScheduleResponse({
      id: 1,
      title: "기도회",
      startAt: value,
    });
    const pad = (n: number) => String(n).padStart(2, "0");
    expect(item?.startDate).toBe(
      `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(local.getDate())}`,
    );
  });

  it("drops items without id, title or a valid start date and sorts by date, time, title", () => {
    const list = mapScheduleList([
      { id: 1, title: "저녁 예배", startAt: "2026-12-05T19:30:00" },
      { id: 2, title: "", startAt: "2026-12-05" },
      { id: 3, title: "날짜 없음", startAt: "언젠가" },
      { id: 4, title: "아침 기도", startAt: "2026-12-05T05:30:00" },
      { id: 5, title: "종일 행사", startAt: "2026-12-05" },
      { id: 6, title: "첫 일정", startAt: "2026-12-01" },
    ]);
    expect(list.map((item) => item.id)).toEqual(["6", "5", "4", "1"]);
    expect(mapScheduleList(null)).toEqual([]);
  });

  it("picks the next few items from today, keeping ones still running today", () => {
    const list = mapScheduleList([
      { id: 1, title: "지난 일정", startAt: "2026-11-28" },
      {
        id: 2,
        title: "진행 중 수련회",
        startAt: "2026-11-30",
        endAt: "2026-12-02",
      },
      { id: 3, title: "다음 주 예배", startAt: "2026-12-06" },
      { id: 4, title: "오늘 예배", startAt: "2026-12-01T19:30:00" },
      { id: 5, title: "먼 일정", startAt: "2027-01-01" },
    ]);
    expect(
      upcomingSchedules(list, "2026-12-01", 3).map((item) => item.id),
    ).toEqual(["2", "4", "3"]);
  });

  it("puts multi-day items on every day inside the range", () => {
    const [item] = mapScheduleList([
      { id: 1, title: "수련회", startAt: "2026-12-30", endAt: "2027-01-02" },
    ]);
    const byDate = groupSchedulesByDate([item], {
      from: "2026-12-01",
      to: "2026-12-31",
    });
    expect(Object.keys(byDate)).toEqual(["2026-12-30", "2026-12-31"]);
    expect(
      filterSchedulesInRange([item], { from: "2027-01-01", to: "2027-01-07" }),
    ).toHaveLength(1);
  });
});

describe("schedule data sources", () => {
  it("requests the proposed endpoint with the range", async () => {
    const request = jest
      .fn()
      .mockResolvedValue([{ id: 1, title: "예배", startAt: "2026-12-06" }]);
    const source = createHttpScheduleDataSource({ request });
    await expect(
      source.fetchSchedules({ from: "2026-11-29", to: "2026-12-12" }),
    ).resolves.toHaveLength(1);
    expect(request).toHaveBeenCalledWith(
      "/api/schedules?from=2026-11-29&to=2026-12-12",
    );
  });

  it("serves mock church items relative to today, only inside the range", async () => {
    const source = createMockScheduleDataSource(() => new Date(2026, 11, 1));
    const items = await source.fetchSchedules({
      from: "2026-12-01",
      to: "2026-12-03",
    });
    expect(items.map((item) => item.title)).toEqual([
      "수요 예배",
      "금요 기도회",
    ]);
    expect(items[0]).toMatchObject({
      startDate: "2026-12-01",
      timeLabel: "오후 7:30",
    });
  });

  it("is off unless the env value is mock or http", async () => {
    expect(resolveScheduleSource(undefined)).toBe("off");
    expect(resolveScheduleSource("yes")).toBe("off");
    expect(resolveScheduleSource("mock")).toBe("mock");
    expect(resolveScheduleSource("http")).toBe("http");
    await expect(
      fetchSchedules({ from: "2026-11-29", to: "2026-12-05" }, "off"),
    ).resolves.toEqual([]);
  });
});
