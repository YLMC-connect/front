import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { createEventInCalendarAsync } from "expo-calendar/legacy";
import { useLocalSearchParams } from "expo-router";
import { addDays, formatMonthDay, toDateKey } from "../../../src/lib/calendar";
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
    // 날짜·시간은 '언제' 한 칸에, 시작 전이면 남은 날을 함께 적는다.
    expect(screen.getByTestId("schedule-detail-date").props.children).toBe(
      formatMonthDay(key),
    );
    expect(screen.getByTestId("schedule-detail-time").props.children).toBe(
      "오후 1:30",
    );
    expect(screen.getByText("5일 뒤 시작")).toBeTruthy();
    expect(screen.getByText("교회 일정")).toBeTruthy();
    expect(
      screen.getByTestId("schedule-detail-content").props.children,
    ).toContain("점심 식사 후");
    expect(screen.getByTestId("schedule-font-size")).toBeTruthy();
  });

  it("shows a multi-day schedule's range and how many days it lasts in one card", async () => {
    // 목업 세미나: 오늘 + 12일부터 이틀, 종일.
    const start = addDays(new Date(), 12);
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ id: "mock-5", date: toDateKey(start) });
    renderWithClient(<ScheduleDetailScreen />);

    expect(await screen.findByText("교회학교 교육목회 세미나")).toBeTruthy();
    expect(screen.getByTestId("schedule-detail-date").props.children).toContain(
      `${formatMonthDay(toDateKey(start))} ~ `,
    );
    expect(screen.getByTestId("schedule-detail-time").props.children).toBe(
      "종일 · 2일 동안",
    );
    expect(screen.getByText("12일 뒤 시작")).toBeTruthy();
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
