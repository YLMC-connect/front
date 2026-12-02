import { screen } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";
import { addDays, formatLongDate, toDateKey } from "../../../src/lib/calendar";
import { renderWithClient } from "../../../src/test/renderWithClient";
import ScheduleDetailScreen from "../[id]";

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
