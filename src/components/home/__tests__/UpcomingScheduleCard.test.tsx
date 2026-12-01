import { fireEvent, screen } from "@testing-library/react-native";
import { useRouter } from "expo-router";
import { renderWithClient } from "../../../test/renderWithClient";
import { UpcomingScheduleCard } from "../UpcomingScheduleCard";

const ORIGINAL = process.env.EXPO_PUBLIC_SCHEDULE_SOURCE;

describe("UpcomingScheduleCard", () => {
  afterEach(() => {
    process.env.EXPO_PUBLIC_SCHEDULE_SOURCE = ORIGINAL;
  });

  it("is hidden while the schedule source is off (no server API yet)", () => {
    delete process.env.EXPO_PUBLIC_SCHEDULE_SOURCE;
    renderWithClient(<UpcomingScheduleCard />);
    expect(screen.queryByTestId("home-upcoming-schedule")).toBeNull();
  });

  it("shows this week's items with counts and switches to next week", async () => {
    process.env.EXPO_PUBLIC_SCHEDULE_SOURCE = "mock";
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    // 목업은 실제 오늘 기준으로 만들어져, 카드에도 같은 오늘을 준다.
    renderWithClient(<UpcomingScheduleCard today={new Date()} />);

    expect(await screen.findByText("진서연")).toBeTruthy();
    expect(screen.getByText("이번 주 3")).toBeTruthy();
    expect(screen.getByText("다음 주 3")).toBeTruthy();

    fireEvent.press(screen.getByTestId("home-schedule-tab-next"));
    expect(await screen.findByText("신임원 모임")).toBeTruthy();
    expect(screen.getByText("오후 1:30 · 비전홀")).toBeTruthy();

    fireEvent.press(screen.getByTestId("home-schedule-open-calendar"));
    expect(push).toHaveBeenCalledWith("/calendar");
  });
});
