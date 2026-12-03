import {
  buildMonthGrid,
  daysBetween,
  eachDateKey,
  formatMonthDay,
  formatLongDate,
  formatShortDate,
  parseDateKey,
  toDateKey,
} from "../calendar";

describe("calendar", () => {
  it("round-trips date keys and keeps only the date part of a datetime", () => {
    expect(toDateKey(new Date(2026, 11, 4))).toBe("2026-12-04");
    expect(toDateKey(parseDateKey("2026-12-04T19:30:00")!)).toBe("2026-12-04");
    expect(parseDateKey("12/04")).toBeNull();
    expect(parseDateKey(undefined)).toBeNull();
  });

  it("builds only the weeks the month needs, starting on Sunday", () => {
    const cells = buildMonthGrid(2026, 11); // 2026년 12월, 1일은 화요일
    expect(cells).toHaveLength(35);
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
    expect(cells[34]).toMatchObject({ key: "2027-01-02", inMonth: false });
  });

  it("uses 4 to 6 weeks depending on the month", () => {
    expect(buildMonthGrid(2026, 1)).toHaveLength(28); // 2026년 2월: 일요일 시작 28일
    expect(buildMonthGrid(2026, 4)).toHaveLength(42); // 2026년 5월: 금요일 시작 31일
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

  it("counts whole days between two date keys", () => {
    expect(daysBetween("2026-12-03", "2026-12-03")).toBe(0);
    expect(daysBetween("2026-12-03", "2026-12-08")).toBe(5);
    expect(daysBetween("2026-12-28", "2027-01-03")).toBe(6);
    expect(daysBetween("2026-12-08", "2026-12-03")).toBe(-5);
    expect(daysBetween("bad", "2026-12-03")).toBeNull();
  });

  it("formats a month-day with the weekday in brackets", () => {
    expect(formatMonthDay("2026-12-07")).toBe("12월 7일(월)");
  });
});
