import { fireEvent, screen } from "@testing-library/react-native";
import { addDays, startOfWeek, toDateKey } from "../../src/lib/calendar";
import { renderWithClient } from "../../src/test/renderWithClient";
import CalendarScreen from "../calendar";

const ORIGINAL = process.env.EXPO_PUBLIC_SCHEDULE_SOURCE;

describe("CalendarScreen", () => {
  afterEach(() => {
    process.env.EXPO_PUBLIC_SCHEDULE_SOURCE = ORIGINAL;
  });

  it("shows a not-ready message while the schedule source is off", () => {
    delete process.env.EXPO_PUBLIC_SCHEDULE_SOURCE;
    renderWithClient(<CalendarScreen />);
    expect(screen.getByTestId("calendar-not-ready")).toBeTruthy();
  });

  it("draws the month and lists the tapped day's items", async () => {
    process.env.EXPO_PUBLIC_SCHEDULE_SOURCE = "mock";
    const today = new Date();
    renderWithClient(<CalendarScreen />);

    expect(
      screen.getByText(`${today.getFullYear()}년 ${today.getMonth() + 1}월`),
    ).toBeTruthy();

    // 목업: 이번 주 일요일 + 5일에 생일 2건
    const key = toDateKey(addDays(startOfWeek(today), 5));
    const inThisMonth = Number(key.slice(5, 7)) === today.getMonth() + 1;
    if (!inThisMonth)
      fireEvent.press(screen.getByTestId("calendar-next-month"));
    fireEvent.press(await screen.findByTestId(`calendar-day-${key}`));

    expect(await screen.findByTestId("calendar-day-row-mock-1")).toBeTruthy();
    expect(screen.getByTestId("calendar-day-row-mock-2")).toBeTruthy();
  });

  it("moves between months and back to today", () => {
    process.env.EXPO_PUBLIC_SCHEDULE_SOURCE = "mock";
    const today = new Date();
    const next = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    renderWithClient(<CalendarScreen />);

    fireEvent.press(screen.getByTestId("calendar-next-month"));
    expect(
      screen.getByText(`${next.getFullYear()}년 ${next.getMonth() + 1}월`),
    ).toBeTruthy();
    fireEvent.press(screen.getByTestId("calendar-today"));
    expect(
      screen.getByText(`${today.getFullYear()}년 ${today.getMonth() + 1}월`),
    ).toBeTruthy();
  });
});
