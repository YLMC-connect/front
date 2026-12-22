import { fireEvent, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { addDays, toDateKey } from "../../src/lib/calendar";
import { useFontSizeStore } from "../../src/store/fontSizeStore";
import { renderWithClient } from "../../src/test/renderWithClient";
import CalendarScreen from "../calendar";

const ORIGINAL = process.env.EXPO_PUBLIC_SCHEDULE_SOURCE;

describe("CalendarScreen", () => {
  beforeEach(() => {
    useFontSizeStore.setState({ level: "normal" });
    process.env.EXPO_PUBLIC_SCHEDULE_SOURCE = "mock";
  });
  afterEach(() => {
    process.env.EXPO_PUBLIC_SCHEDULE_SOURCE = ORIGINAL;
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("shows a not-ready message when the schedule source is off", () => {
    process.env.EXPO_PUBLIC_SCHEDULE_SOURCE = "off";
    renderWithClient(<CalendarScreen />);
    expect(screen.getByTestId("calendar-not-ready")).toBeTruthy();
  });

  it("opens the tapped day's schedule in the detail screen", async () => {
    const today = new Date();
    const key = toDateKey(addDays(today, 5));
    jest.mocked(useLocalSearchParams).mockReturnValue({ date: key });
    renderWithClient(<CalendarScreen />);

    fireEvent.press(await screen.findByTestId(`calendar-day-${key}`));
    const row = await screen.findByTestId("calendar-day-row-mock-3");
    // 달력 칸 막대와 아래 목록에 함께 보인다.
    expect(screen.getAllByText("청년부 임원 모임")).toHaveLength(2);
    fireEvent.press(row);
    expect(router.push).toHaveBeenCalledWith({
      pathname: "/schedule/[id]",
      params: { id: "mock-3", date: key },
    });
  });

  it("switches to the list view grouped by date", async () => {
    const today = new Date();
    renderWithClient(<CalendarScreen />);
    fireEvent.press(screen.getByTestId("calendar-mode-list"));
    expect(await screen.findByTestId("calendar-list")).toBeTruthy();
    expect(
      screen.getByTestId(`calendar-list-row-${toDateKey(today)}-mock-1`),
    ).toBeTruthy();
  });

  it("shows a multi-day schedule once in the list view", async () => {
    const today = new Date();
    // 목업: 오늘 + 12일부터 이틀짜리 세미나
    const start = addDays(today, 12);
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ date: toDateKey(start) });
    renderWithClient(<CalendarScreen />);
    fireEvent.press(screen.getByTestId("calendar-mode-list"));
    expect(await screen.findByTestId("calendar-list")).toBeTruthy();
    expect(screen.getAllByText("교회학교 교육목회 세미나")).toHaveLength(1);
  });

  it("draws a multi-day schedule as one bar across the days so the title is not cut at the first cell", async () => {
    // 날짜만 고정한다(타이머는 진짜 그대로). 목업 세미나는 오늘+12일부터 이틀 → 12.13(일)~12.14(월).
    jest.useFakeTimers({
      now: new Date(2026, 11, 1, 9),
      doNotFake: [
        "setTimeout",
        "clearTimeout",
        "setInterval",
        "clearInterval",
        "setImmediate",
        "clearImmediate",
        "nextTick",
        "queueMicrotask",
        "requestAnimationFrame",
        "cancelAnimationFrame",
      ],
    });
    try {
      renderWithClient(<CalendarScreen />);
      const first = await screen.findByTestId("calendar-bar-2026-12-13-mock-5");
      expect(StyleSheet.flatten(first.props.style).width).toBe("200%");
      // 다음 날 칸은 자리만 비워 둔다
      expect(screen.queryByTestId("calendar-bar-2026-12-14-mock-5")).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it("starts in the list view with large text", async () => {
    useFontSizeStore.setState({ level: "xlarge" });
    renderWithClient(<CalendarScreen />);
    expect(await screen.findByTestId("calendar-list")).toBeTruthy();
  });

  it("opens on the date passed in and moves back to today", () => {
    const today = new Date();
    jest.mocked(useLocalSearchParams).mockReturnValue({ date: "2027-03-15" });
    renderWithClient(<CalendarScreen />);
    expect(screen.getByText("2027년 3월")).toBeTruthy();
    fireEvent.press(screen.getByTestId("calendar-today"));
    expect(
      screen.getByText(`${today.getFullYear()}년 ${today.getMonth() + 1}월`),
    ).toBeTruthy();
  });

  it("keeps the month arrows next to the month title, not at the screen edges", () => {
    renderWithClient(<CalendarScreen />);
    const header = screen.getByTestId("calendar-month-header");
    const style = Array.isArray(header.props.style)
      ? Object.assign({}, ...header.props.style)
      : header.props.style;
    expect(style.justifyContent).toBe("center");
    expect(screen.getByTestId("calendar-prev-month")).toBeTruthy();
    expect(screen.getByTestId("calendar-next-month")).toBeTruthy();
  });

  it("shows a one-line empty box for a day without schedules that opens the month list", async () => {
    // 목업은 오늘 기준 앞으로의 날에만 일정이 있어, 지난달 1일은 비어 있다.
    const lastMonth = new Date();
    lastMonth.setDate(1);
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ date: toDateKey(lastMonth) });
    renderWithClient(<CalendarScreen />);

    expect(await screen.findByText("이날은 일정이 없어요")).toBeTruthy();
    fireEvent.press(screen.getByTestId("calendar-day-empty-action"));
    expect(await screen.findByTestId("calendar-list")).toBeTruthy();
  });
});
