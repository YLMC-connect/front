import { fireEvent, screen } from "@testing-library/react-native";
import { useRouter } from "expo-router";
import { toDateKey } from "../../../lib/calendar";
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

  it("lists the next church schedules in order without week tabs", async () => {
    process.env.EXPO_PUBLIC_SCHEDULE_SOURCE = "mock";
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    // 목업은 실제 오늘 기준이라 카드에도 같은 오늘을 준다.
    const today = new Date();
    renderWithClient(<UpcomingScheduleCard today={today} />);

    expect(await screen.findByText("수요 예배")).toBeTruthy();
    expect(screen.getByText("오늘")).toBeTruthy();
    expect(screen.getByText("금요 기도회")).toBeTruthy();
    expect(screen.getByText("신임원 모임")).toBeTruthy();
    expect(screen.getByText("성탄 찬양 연습")).toBeTruthy();
    // 지난 일정과 4개를 넘는 일정은 보이지 않는다.
    expect(screen.queryByText("구역장 모임")).toBeNull();
    expect(screen.queryByText("교회학교 교육목회 세미나")).toBeNull();
    expect(screen.queryByText(/이번 주/)).toBeNull();

    fireEvent.press(screen.getByTestId("home-schedule-row-mock-2"));
    expect(push).toHaveBeenCalledWith({
      pathname: "/calendar",
      params: { date: toDateKey(today) },
    });
    fireEvent.press(screen.getByTestId("home-schedule-open-calendar"));
    expect(push).toHaveBeenCalledWith("/calendar");
  });
});
