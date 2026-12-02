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

  it("is hidden when the schedule source is off", () => {
    process.env.EXPO_PUBLIC_SCHEDULE_SOURCE = "off";
    renderWithClient(<UpcomingScheduleCard />);
    expect(screen.queryByTestId("home-upcoming-schedule")).toBeNull();
  });

  it("puts today's schedule on top in large text, then the next ones in order", async () => {
    process.env.EXPO_PUBLIC_SCHEDULE_SOURCE = "mock";
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    const today = new Date();
    renderWithClient(<UpcomingScheduleCard today={today} />);

    expect(await screen.findByTestId("home-schedule-today")).toBeTruthy();
    expect(
      screen.getByText("오늘 · 오후 7:30 ~ 오후 9:00 · 열린문교회"),
    ).toBeTruthy();
    expect(screen.getByText("수요 예배")).toBeTruthy();

    expect(screen.getByText("금요 기도회")).toBeTruthy();
    expect(screen.getByText("청년부 임원 모임")).toBeTruthy();
    expect(screen.getByText("성탄 찬양 연습")).toBeTruthy();
    // 부서·시각을 둘째 줄 한 줄로 보인다.
    expect(screen.getByText("청년부 · 오후 1:30")).toBeTruthy();
    // 지난 일정과 3개를 넘는 일정은 보이지 않는다.
    expect(screen.queryByText("교회학교 교육목회 세미나")).toBeNull();
    expect(screen.queryByText("추수감사 예배")).toBeNull();
    expect(screen.queryByText("성탄 감사 예배")).toBeNull();

    fireEvent.press(screen.getByTestId("home-schedule-today-mock-1"));
    expect(push).toHaveBeenLastCalledWith({
      pathname: "/schedule/[id]",
      params: { id: "mock-1", date: toDateKey(today) },
    });
    fireEvent.press(screen.getByTestId("home-schedule-open-calendar"));
    expect(push).toHaveBeenLastCalledWith("/calendar");
  });
});
