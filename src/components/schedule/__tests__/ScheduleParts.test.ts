import type { ScheduleItem } from "../../../types/schedule";
import {
  scheduleDateRangeText,
  scheduleDurationText,
  scheduleStartsInText,
} from "../ScheduleParts";

function item(startDate: string, endDate = startDate): ScheduleItem {
  return { id: "1", title: "앱 테스트", startDate, endDate, allDay: true };
}

describe("schedule detail texts", () => {
  it("writes the date range in one line, dropping the month when it does not change", () => {
    expect(scheduleDateRangeText(item("2026-12-07"))).toBe("12월 7일(월)");
    expect(scheduleDateRangeText(item("2026-12-07", "2026-12-19"))).toBe(
      "12월 7일(월) ~ 19일(토)",
    );
    expect(scheduleDateRangeText(item("2026-12-28", "2027-01-03"))).toBe(
      "12월 28일(월) ~ 1월 3일(일)",
    );
  });

  it("says how many days a multi-day schedule lasts, counting both ends", () => {
    expect(scheduleDurationText(item("2026-12-07", "2026-12-19"))).toBe(
      "13일 동안",
    );
    expect(scheduleDurationText(item("2026-12-07"))).toBeUndefined();
  });

  it("says how soon it starts only before it starts", () => {
    const schedule = item("2026-12-07", "2026-12-19");
    expect(scheduleStartsInText(schedule, "2026-12-02")).toBe("5일 뒤 시작");
    expect(scheduleStartsInText(schedule, "2026-12-06")).toBe("내일 시작");
    expect(scheduleStartsInText(schedule, "2026-12-07")).toBeUndefined();
    expect(scheduleStartsInText(schedule, "2026-12-10")).toBeUndefined();
  });
});
