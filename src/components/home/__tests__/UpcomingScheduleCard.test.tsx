import { fireEvent, screen } from "@testing-library/react-native";
import { useRouter } from "expo-router";
import { toDateKey } from "../../../lib/calendar";
import { renderWithClient } from "../../../test/renderWithClient";
import {
  UpcomingScheduleCard,
  scheduleDateText,
  splitTodaySchedules,
} from "../UpcomingScheduleCard";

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
    // 첫 줄은 날짜(·시각) 뒤에 부서. 부서는 넘치면 "…"로 줄인다.
    const part = screen.getByTestId("home-schedule-part-mock-2");
    expect(part.props.children).toBe(" · 열린문교회");
    expect(part.props.numberOfLines).toBe(1);
    expect(part.props.ellipsizeMode).toBe("tail");
    // 지난 일정과, 오늘 1줄 + 다가오는 1줄(모두 2줄)을 넘는 일정은 보이지 않는다.
    expect(screen.queryByText("청년부 임원 모임")).toBeNull();
    expect(screen.queryByText("성탄 찬양 연습")).toBeNull();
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

  it("keeps the card at two rows: up to two today, the rest upcoming", () => {
    const item = (id: string, date: string) => ({
      id,
      title: id,
      startDate: date,
      endDate: date,
      allDay: true,
    });
    const todayKey = "2026-12-15";
    const later = ["a", "b", "c", "d", "e"].map((id, i) =>
      item(id, `2026-12-${20 + i}`),
    );
    const todays = (n: number) =>
      Array.from({ length: n }, (_, i) => item(`t${i}`, todayKey));

    const none = splitTodaySchedules(later, todayKey);
    expect(none.today).toHaveLength(0);
    expect(none.later.map((x) => x.id)).toEqual(["a", "b"]);

    const one = splitTodaySchedules([...todays(1), ...later], todayKey);
    expect(one.today).toHaveLength(1);
    expect(one.later.map((x) => x.id)).toEqual(["a"]);

    const two = splitTodaySchedules([...todays(2), ...later], todayKey);
    expect(two.today).toHaveLength(2);
    expect(two.todayMore).toBe(0);
    expect(two.later).toHaveLength(0);

    const three = splitTodaySchedules([...todays(3), ...later], todayKey);
    expect(three.today).toHaveLength(2);
    expect(three.todayMore).toBe(1);
    expect(three.later).toHaveLength(0);
  });

  it("writes the start date and adds the end date with ~, then the time", () => {
    const base = {
      id: "1",
      title: "앱 테스트",
      startDate: "2026-12-07",
      endDate: "2026-12-19",
      allDay: true,
    };
    expect(scheduleDateText(base)).toBe("12.07 (월) ~ 12.19 (토)");
    expect(
      scheduleDateText({
        ...base,
        endDate: "2026-12-07",
        allDay: false,
        timeLabel: "오후 7:30",
      }),
    ).toBe("12.07 (월) 오후 7:30");
  });
});
