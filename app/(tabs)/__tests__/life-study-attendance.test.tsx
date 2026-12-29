import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import LifeStudyAttendanceScreen from "../../life-study/attendance";
import { toDateKey } from "../../../src/lib/calendar";
import * as lifeStudyService from "../../../src/services/lifeStudyService";
import { renderWithClient } from "../../../src/test/renderWithClient";
import type { LifeStudyAttendanceRosterDto } from "../../../src/types/lifeStudyApi";

function daysFromToday(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

function roster(
  classId: number,
  attended: Record<string, boolean>,
): LifeStudyAttendanceRosterDto {
  return {
    classId,
    cohortId: 7,
    classNum: classId,
    classDate: "",
    classStatus: 1,
    totalClassCount: 3,
    students: [
      {
        userId: "a",
        userName: "김가",
        attended: attended.a ?? false,
        attendCount: 1,
      },
      {
        userId: "b",
        userName: "이나",
        attended: attended.b ?? false,
        attendCount: 0,
      },
    ],
  };
}

describe("삶공부 출석체크 화면", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.mocked(useRouter).mockReturnValue({ back: jest.fn() } as never);
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ cohortId: "7", title: "로마서 3기" });
  });

  it("지난 수업 중 가장 최근 주차를 먼저 보이고, 누르면 출석 처리한다", async () => {
    jest.spyOn(lifeStudyService, "fetchLifeStudyClasses").mockResolvedValue([
      {
        id: 1,
        classNum: 1,
        classDate: daysFromToday(-8),
        classStatus: 1,
        attendCount: 0,
      },
      {
        id: 2,
        classNum: 2,
        classDate: daysFromToday(-1),
        classStatus: 1,
        attendCount: 0,
      },
      {
        id: 3,
        classNum: 3,
        classDate: daysFromToday(6),
        classStatus: 1,
        attendCount: 0,
      },
    ]);
    const fetchRoster = jest
      .spyOn(lifeStudyService, "fetchLifeStudyAttendanceRoster")
      .mockImplementation(async (classId) => roster(Number(classId), {}));
    const setAttendance = jest
      .spyOn(lifeStudyService, "setLifeStudyAttendance")
      .mockResolvedValue(roster(2, { a: true }));

    renderWithClient(<LifeStudyAttendanceScreen />);

    expect(await screen.findByText("김가")).toBeTruthy();
    expect(fetchRoster).toHaveBeenCalledWith("2");
    // 아직 안 한 3주차는 칩에 없다
    expect(screen.queryByText("3주차")).toBeNull();
    expect(screen.getByText("1주차")).toBeTruthy();

    fireEvent.press(screen.getByTestId("attendance-toggle-a"));
    await waitFor(() =>
      expect(setAttendance).toHaveBeenCalledWith("2", {
        userId: "a",
        attended: true,
      }),
    );
    expect(await screen.findByText("출석함")).toBeTruthy();
  });

  it("저장이 끝나기 전에 다른 주차로 옮겨도, 저장이 끝나면 그 주차 출석부를 다시 받는다", async () => {
    jest.spyOn(lifeStudyService, "fetchLifeStudyClasses").mockResolvedValue([
      {
        id: 1,
        classNum: 1,
        classDate: daysFromToday(-8),
        classStatus: 1,
        attendCount: 0,
      },
      {
        id: 2,
        classNum: 2,
        classDate: daysFromToday(-1),
        classStatus: 1,
        attendCount: 0,
      },
    ]);
    const fetchRoster = jest
      .spyOn(lifeStudyService, "fetchLifeStudyAttendanceRoster")
      .mockImplementation(async (classId) => roster(Number(classId), {}));
    let finishSave: (value: LifeStudyAttendanceRosterDto) => void = () => {};
    jest.spyOn(lifeStudyService, "setLifeStudyAttendance").mockImplementation(
      () =>
        new Promise((resolve) => {
          finishSave = resolve;
        }),
    );

    renderWithClient(<LifeStudyAttendanceScreen />);
    expect(await screen.findByText("김가")).toBeTruthy();

    // 1주차에서 출석을 누르고, 응답 전에 2주차로 옮긴다
    fireEvent.press(screen.getByText("1주차"));
    await waitFor(() => expect(fetchRoster).toHaveBeenCalledWith("1"));
    fireEvent.press(await screen.findByTestId("attendance-toggle-b"));
    fireEvent.press(screen.getByText("2주차"));
    const week2Calls = () =>
      fetchRoster.mock.calls.filter(([id]) => id === "2").length;
    await waitFor(() => expect(week2Calls()).toBeGreaterThanOrEqual(2));
    const before = week2Calls();

    // 저장이 끝나면 지금 보고 있는 2주차 출석부(누적 출석 횟수)를 다시 받는다
    await act(async () => finishSave(roster(1, { b: true })));
    await waitFor(() => expect(week2Calls()).toBeGreaterThan(before));
  });

  it("저장 중에도 다른 수강생 줄은 바로 누를 수 있고, 저장 중인 줄만 잠긴다", async () => {
    jest.spyOn(lifeStudyService, "fetchLifeStudyClasses").mockResolvedValue([
      {
        id: 2,
        classNum: 1,
        classDate: daysFromToday(-1),
        classStatus: 1,
        attendCount: 0,
      },
    ]);
    jest
      .spyOn(lifeStudyService, "fetchLifeStudyAttendanceRoster")
      .mockImplementation(async (classId) => roster(Number(classId), {}));
    const finishes: Record<string, () => void> = {};
    const setAttendance = jest
      .spyOn(lifeStudyService, "setLifeStudyAttendance")
      .mockImplementation(
        (_classId, input) =>
          new Promise((resolve) => {
            finishes[input.userId] = () =>
              resolve(roster(2, { [input.userId]: true }));
          }),
      );

    renderWithClient(<LifeStudyAttendanceScreen />);
    expect(await screen.findByText("김가")).toBeTruthy();
    expect(screen.getByText("아직 안 온 분 2명")).toBeTruthy();

    fireEvent.press(screen.getByTestId("attendance-row-a"));
    await waitFor(() => expect(setAttendance).toHaveBeenCalledTimes(1));
    // 저장 중인 김가 줄은 잠기고, 이나 줄은 눌린다
    fireEvent.press(screen.getByTestId("attendance-row-a"));
    fireEvent.press(screen.getByTestId("attendance-row-b"));
    await waitFor(() => expect(setAttendance).toHaveBeenCalledTimes(2));
    expect(setAttendance).toHaveBeenLastCalledWith("2", {
      userId: "b",
      attended: true,
    });

    // 응답이 거꾸로 와도 두 사람 모두 출석으로 남는다
    await act(async () => finishes.b?.());
    await act(async () => finishes.a?.());
    await waitFor(() => expect(screen.getAllByText("출석함")).toHaveLength(2));
    expect(screen.getByText("모두 출석했어요")).toBeTruthy();
  });

  it("기수 정보 없이 열면 상세로 돌아가기 버튼을 보인다", () => {
    const back = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ back } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({});

    renderWithClient(<LifeStudyAttendanceScreen />);

    expect(screen.getByText("기수 정보를 찾을 수 없어요")).toBeTruthy();
    fireEvent.press(screen.getByTestId("attendance-no-cohort-action"));
    expect(back).toHaveBeenCalled();
  });

  it("첫 수업 전이면 안내만 보인다", async () => {
    jest.spyOn(lifeStudyService, "fetchLifeStudyClasses").mockResolvedValue([
      {
        id: 1,
        classNum: 1,
        classDate: daysFromToday(3),
        classStatus: 1,
        attendCount: 0,
      },
    ]);

    renderWithClient(<LifeStudyAttendanceScreen />);

    expect(
      await screen.findByTestId("attendance-before-first-class"),
    ).toBeTruthy();
    expect(screen.getByText("아직 수업 전이에요")).toBeTruthy();
  });
});
