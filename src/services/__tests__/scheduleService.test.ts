import { createHttpScheduleDataSource } from "../scheduleHttpDataSource";
import {
  filterSchedulesInRange,
  groupSchedulesByDate,
  mapScheduleList,
  mapScheduleResponse,
} from "../scheduleMapper";
import { createMockScheduleDataSource } from "../scheduleMockDataSource";
import { fetchSchedules, resolveScheduleSource } from "../scheduleService";

describe("scheduleMapper", () => {
  it("maps the proposed server item to a schedule item", () => {
    expect(
      mapScheduleResponse({
        id: 7,
        type: "EVENT",
        title: " 신임원 모임 ",
        startAt: "2026-12-13T13:30:00",
        endAt: null,
        location: "비전홀",
      }),
    ).toEqual({
      id: "7",
      kind: "event",
      title: "신임원 모임",
      startDate: "2026-12-13",
      endDate: "2026-12-13",
      timeLabel: "오후 1:30",
      place: "비전홀",
      description: undefined,
    });
  });

  it("treats BIRTHDAY as a birthday, all-day items have no time", () => {
    expect(
      mapScheduleResponse({
        id: "b1",
        type: "birthday",
        title: "진서연",
        startAt: "2026-12-01",
      }),
    ).toMatchObject({ kind: "birthday", timeLabel: undefined });
    expect(
      mapScheduleResponse({
        id: 1,
        title: "예배",
        startAt: "2026-12-01T10:00:00",
        allDay: true,
      })?.timeLabel,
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

  it("drops items without id, title or a valid start date and sorts the rest", () => {
    const list = mapScheduleList([
      { id: 1, title: "B 일정", startAt: "2026-12-05" },
      { id: 2, title: "", startAt: "2026-12-05" },
      { id: 3, title: "날짜 없음", startAt: "언젠가" },
      { id: 4, type: "BIRTHDAY", title: "김은서", startAt: "2026-12-05" },
      { id: 5, title: "A 일정", startAt: "2026-12-01" },
    ]);
    expect(list.map((item) => item.id)).toEqual(["5", "4", "1"]);
    expect(mapScheduleList(null)).toEqual([]);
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

  it("serves mock items relative to today, only inside the range", async () => {
    const source = createMockScheduleDataSource(() => new Date(2026, 11, 1));
    const items = await source.fetchSchedules({
      from: "2026-11-29",
      to: "2026-12-05",
    });
    expect(items.map((item) => item.title)).toEqual([
      "진서연",
      "신유민",
      "채평강",
    ]);
    expect(items[0]).toMatchObject({
      kind: "birthday",
      startDate: "2026-12-01",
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
