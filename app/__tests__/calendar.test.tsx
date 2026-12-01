import { fireEvent, screen } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";
import { addDays, toDateKey } from "../../src/lib/calendar";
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

    // 목업: 오늘 + 5일에 신임원 모임
    const key = toDateKey(addDays(today, 5));
    const inThisMonth = Number(key.slice(5, 7)) === today.getMonth() + 1;
    if (!inThisMonth)
      fireEvent.press(screen.getByTestId("calendar-next-month"));
    fireEvent.press(await screen.findByTestId(`calendar-day-${key}`));

    expect(await screen.findByTestId("calendar-day-row-mock-4")).toBeTruthy();
    expect(screen.getByText("오후 1:30")).toBeTruthy();
    expect(screen.getByText("비전홀")).toBeTruthy();
  });

  it("opens on the date passed from the home card", async () => {
    process.env.EXPO_PUBLIC_SCHEDULE_SOURCE = "mock";
    jest.mocked(useLocalSearchParams).mockReturnValue({ date: "2027-03-15" });
    renderWithClient(<CalendarScreen />);
    expect(screen.getByText("2027년 3월")).toBeTruthy();
    expect(screen.getByText("3월 15일 월요일")).toBeTruthy();
    jest.mocked(useLocalSearchParams).mockReturnValue({});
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
