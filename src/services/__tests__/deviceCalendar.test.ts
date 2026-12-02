import { createEventInCalendarAsync } from "expo-calendar/legacy";
import type { ScheduleItem } from "../../types/schedule";
import {
  addScheduleToDeviceCalendar,
  toDeviceCalendarEvent,
} from "../deviceCalendar";

jest.mock("expo-calendar/legacy", () => ({
  createEventInCalendarAsync: jest.fn(),
}));

const base: ScheduleItem = {
  id: "1",
  title: "수요 예배",
  startDate: "2026-12-02",
  endDate: "2026-12-02",
  allDay: false,
  timeLabel: "오후 7:30",
  endTimeLabel: "오후 9:00",
  description: "본당",
};

describe("deviceCalendar", () => {
  it("uses the start and end times in Korean time", () => {
    const event = toDeviceCalendarEvent(base);
    expect(event).toMatchObject({
      title: "수요 예배",
      notes: "본당",
      allDay: false,
      timeZone: "Asia/Seoul",
    });
    expect(event.startDate).toEqual(new Date(2026, 11, 2, 19, 30));
    expect(event.endDate).toEqual(new Date(2026, 11, 2, 21, 0));
  });

  it("makes a one-hour event when there is no end time", () => {
    const event = toDeviceCalendarEvent({ ...base, endTimeLabel: undefined });
    expect(event.endDate).toEqual(new Date(2026, 11, 2, 20, 30));
  });

  it("ends an all-day multi-day event at midnight after the last day", () => {
    const event = toDeviceCalendarEvent({
      ...base,
      allDay: true,
      timeLabel: undefined,
      endTimeLabel: undefined,
      endDate: "2026-12-04",
    });
    expect(event.allDay).toBe(true);
    expect(event.startDate).toEqual(new Date(2026, 11, 2));
    expect(event.endDate).toEqual(new Date(2026, 11, 5));
  });

  it("opens the system new-event screen and returns what the user did", async () => {
    jest.mocked(createEventInCalendarAsync).mockResolvedValue({
      action: "saved",
      id: "e1",
    } as never);
    await expect(addScheduleToDeviceCalendar(base)).resolves.toBe("saved");
    expect(createEventInCalendarAsync).toHaveBeenCalledWith(
      expect.objectContaining({ title: "수요 예배" }),
    );
  });
});
