import {
  buildMonthGrid,
  eachDateKey,
  formatLongDate,
  formatShortDate,
  parseDateKey,
  toDateKey,
  weekRange,
} from "../calendar";

describe("calendar", () => {
  it("round-trips date keys and keeps only the date part of a datetime", () => {
    expect(toDateKey(new Date(2026, 11, 4))).toBe("2026-12-04");
    expect(toDateKey(parseDateKey("2026-12-04T19:30:00")!)).toBe("2026-12-04");
    expect(parseDateKey("12/04")).toBeNull();
    expect(parseDateKey(undefined)).toBeNull();
  });

  it("builds a fixed 6-week grid starting on Sunday", () => {
    const cells = buildMonthGrid(2026, 11); // 2026년 12월, 1일은 화요일
    expect(cells).toHaveLength(42);
    expect(cells[0]).toMatchObject({
      key: "2026-11-29",
      weekday: 0,
      inMonth: false,
    });
    expect(cells[2]).toMatchObject({
      key: "2026-12-01",
      day: 1,
      inMonth: true,
    });
    expect(cells[41]).toMatchObject({ key: "2027-01-09", inMonth: false });
  });

  it("returns this week and next week as Sunday–Saturday ranges", () => {
    const today = new Date(2026, 11, 1); // 화요일
    expect(weekRange(today, 0)).toEqual({
      from: "2026-11-29",
      to: "2026-12-05",
    });
    expect(weekRange(today, 1)).toEqual({
      from: "2026-12-06",
      to: "2026-12-12",
    });
  });

  it("formats short and long Korean dates", () => {
    expect(formatShortDate("2026-12-04")).toBe("12.04 (금)");
    expect(formatLongDate("2026-12-04")).toBe("12월 4일 금요일");
  });

  it("lists each day of a multi-day range and falls back to the start day", () => {
    expect(eachDateKey("2026-12-31", "2027-01-02")).toEqual([
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
    expect(eachDateKey("2026-12-04", "2026-12-01")).toEqual(["2026-12-04"]);
  });
});
