import {
  formatVolunteerSchedule,
  formatVolunteerTime,
  parseVolunteerSchedule,
} from "../volunteerSchedule";

describe("volunteerSchedule", () => {
  it("writes date and time as one schedule text", () => {
    expect(
      formatVolunteerSchedule(new Date(2026, 11, 24), { hour: 14, minute: 0 }),
    ).toBe("2026.12.24 (목) 오후 2:00");
    expect(formatVolunteerTime({ hour: 0, minute: 30 })).toBe("오전 12:30");
    expect(formatVolunteerTime({ hour: 12, minute: 0 })).toBe("오후 12:00");
  });

  it("reads back the text it wrote", () => {
    const parsed = parseVolunteerSchedule("2026.12.24 (목) 오전 9:30");
    expect(parsed?.date.getFullYear()).toBe(2026);
    expect(parsed?.date.getMonth()).toBe(11);
    expect(parsed?.date.getDate()).toBe(24);
    expect(parsed?.time).toEqual({ hour: 9, minute: 30 });
    expect(parseVolunteerSchedule("2026.12.24 (목) 오후 12:00")?.time).toEqual({
      hour: 12,
      minute: 0,
    });
  });

  it("leaves other schedule text alone", () => {
    expect(parseVolunteerSchedule("주일 10:30")).toBeNull();
    expect(parseVolunteerSchedule("2026.02.30 (월) 오전 9:00")).toBeNull();
  });
});
