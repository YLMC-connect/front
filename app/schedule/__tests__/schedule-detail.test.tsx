import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { createEventInCalendarAsync } from "expo-calendar/legacy";
import { useLocalSearchParams } from "expo-router";
import { addDays, formatLongDate, toDateKey } from "../../../src/lib/calendar";
import { renderWithClient } from "../../../src/test/renderWithClient";
import ScheduleDetailScreen from "../[id]";

jest.mock("expo-calendar/legacy", () => ({
  createEventInCalendarAsync: jest.fn(),
}));

const ORIGINAL = process.env.EXPO_PUBLIC_SCHEDULE_SOURCE;

describe("ScheduleDetailScreen", () => {
  beforeEach(() => {
    process.env.EXPO_PUBLIC_SCHEDULE_SOURCE = "mock";
  });
  afterEach(() => {
    process.env.EXPO_PUBLIC_SCHEDULE_SOURCE = ORIGINAL;
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("shows title, part, date, time and content large", async () => {
    const key = toDateKey(addDays(new Date(), 5));
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ id: "mock-3", date: key });
    renderWithClient(<ScheduleDetailScreen />);

    expect(await screen.findByText("청년부 임원 모임")).toBeTruthy();
    expect(screen.getByText("청년부")).toBeTruthy();
    expect(screen.getByText(formatLongDate(key))).toBeTruthy();
    expect(screen.getByText("오후 1:30")).toBeTruthy();
    expect(
      screen.getByTestId("schedule-detail-content").props.children,
    ).toContain("점심 식사 후");
    expect(screen.getByTestId("schedule-font-size")).toBeTruthy();
  });

  it("adds the schedule to the phone calendar and says it was saved", async () => {
    jest.mocked(createEventInCalendarAsync).mockResolvedValue({
      action: "saved",
      id: "e1",
    } as never);
    const key = toDateKey(addDays(new Date(), 5));
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ id: "mock-3", date: key });
    renderWithClient(<ScheduleDetailScreen />);

    fireEvent.press(await screen.findByTestId("schedule-detail-add-calendar"));
    await waitFor(() =>
      expect(screen.getByText("내 캘린더에 저장했어요")).toBeTruthy(),
    );
    expect(createEventInCalendarAsync).toHaveBeenCalledWith(
      expect.objectContaining({ title: "청년부 임원 모임", allDay: false }),
    );
  });

  it("shows a not-ready message instead of loading forever when off", () => {
    process.env.EXPO_PUBLIC_SCHEDULE_SOURCE = "off";
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ id: "1", date: "2026-12-01" });
    renderWithClient(<ScheduleDetailScreen />);
    expect(screen.getByTestId("schedule-detail-not-ready")).toBeTruthy();
  });

  it("says it cannot find a schedule that is not in that month", async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ id: "nope", date: "2026-12-01" });
    renderWithClient(<ScheduleDetailScreen />);
    expect(await screen.findByText(/일정을 찾을 수 없어요/)).toBeTruthy();
  });
});
