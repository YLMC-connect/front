import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react-native";
import {
  router,
  useLocalSearchParams,
  usePathname,
  useRouter,
} from "expo-router";
import LifeStudyDetailScreen from "../../life-study/[id]";
import LifeStudyApplyScreenRoute from "../../life-study/apply";
import LifeStudyScreen from "../../life-study";
import { renderWithClient } from "../../../src/test/renderWithClient";
import * as lifeStudyService from "../../../src/services/lifeStudyService";
import * as mypageService from "../../../src/services/mypageService";

// 창 닫힘 막기(usePreventRemove)는 네비게이터가 있어야 돌아서 화면 테스트에선 비워 둔다.
import { mockTabServices } from "../../../src/test/mockTabServices";

jest.mock("expo-router/react-navigation", () => ({
  usePreventRemove: jest.fn(),
}));

describe("life-study smoke screens", () => {
  beforeEach(mockTabServices);

  it("shows the not-found state instead of sample copy when the route id is missing", async () => {
    renderWithClient(<LifeStudyDetailScreen />);

    expect(await screen.findByText("과정 정보를 찾을 수 없어요.")).toBeTruthy();
    expect(screen.queryByText("생명의 삶")).toBeNull();
  });

  it("기수 ID 로 들어오면 기수 상세를 받을 때까지 과정 정보로 반쯤 그리지 않는다", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({
      id: "life-overview-course-1",
      cohortId: "77",
    });
    jest
      .spyOn(lifeStudyService, "fetchLifeStudyCohortDetail")
      .mockReturnValue(new Promise(() => {}));
    renderWithClient(<LifeStudyDetailScreen />);

    await waitFor(() =>
      expect(lifeStudyService.fetchLifeStudyCohortDetail).toHaveBeenCalledWith(
        "77",
      ),
    );
    // 과정 목록(개요)은 다 받은 뒤에도 기수 상세를 기다린다
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(lifeStudyService.fetchLifeStudyOverview).toHaveBeenCalled();
    expect(screen.getByTestId("life-study-detail-skeleton")).toBeTruthy();
    expect(screen.queryByText("지금 모집 중인 기수가 없어요")).toBeNull();
  });

  it("삶공부 카드·상세는 기수 · 주 수 · 강사 · 팀장을 같은 규칙으로 보인다", async () => {
    const openCourse = {
      id: "life-overview-open-1",
      cohortId: "12",
      cohortNumber: 12,
      title: "생명의 삶",
      kind: "required" as const,
      weekCount: 13,
      instructorName: "박귀원",
      teamLeaderName: "김팀장",
      summary: "",
      applicationPeriod: "2026-06-24 ~ 2026-07-05",
      applicationEndDate: "2026-07-05",
      lifeStudyDate: "2026-07-08",
      yoil: 3,
      capacity: 24,
      enrolledCount: 18,
    };
    jest.spyOn(lifeStudyService, "fetchLifeStudyOverview").mockResolvedValue({
      path: { completedRequired: 0, totalRequired: 0 },
      openCourses: [openCourse],
      courses: [
        {
          id: "life-overview-open-1",
          title: "생명의 삶",
          kind: "required",
          weekCount: 13,
          instructorName: "",
          teamLeaderName: "김팀장",
          summary: "",
        },
      ],
    } as never);
    const list = renderWithClient(<LifeStudyScreen />);

    // 신청 가능 카드: 마감 배지 → "12기 과정명" → 일정 줄 → 강사·팀장 줄 → 신청 인원 막대
    expect(await screen.findByText("강사 박귀원 · 팀장 김팀장")).toBeTruthy();
    expect(screen.getByText("12기 생명의 삶")).toBeTruthy();
    expect(screen.getByText("07.05 마감")).toBeTruthy();
    expect(screen.getByTestId("life-study-row-12-schedule")).toHaveTextContent(
      "매주 수 · 13주 · 07.08 개강",
    );
    const seats = screen.getByTestId("life-study-row-12-seats");
    expect(seats).toHaveTextContent("18 / 24명 신청", { exact: false });
    expect(seats).toHaveTextContent("6자리 남음", { exact: false });
    // 막대가 카드 끝까지 가게 › 는 두지 않는다
    expect(screen.queryByTestId("card-chevron")).toBeNull();
    list.unmount();

    jest.mocked(useLocalSearchParams).mockReturnValue({
      id: "life-overview-open-1",
      cohortId: "12",
    });
    renderWithClient(<LifeStudyDetailScreen />);
    // 상세: 제목에 기수, 정보 줄에 일정·기간 / 남은 자리 / 마감, 함께하는 분에 강사·팀장
    expect(
      await screen.findByTestId("life-study-detail-meta"),
    ).toHaveTextContent("12기 · 13주");
    const hero = screen.getByTestId("life-study-detail-hero");
    expect(hero).toHaveTextContent("12기 생명의 삶", { exact: false });
    expect(hero).toHaveTextContent("모집 중", { exact: false });
    // 마지막 수업일은 개강일 + 12주로 계산한다
    const schedule = screen.getByTestId("life-study-detail-row-schedule");
    expect(schedule).toHaveTextContent("매주 수 · 13주", { exact: false });
    expect(schedule).toHaveTextContent("07.08 ~ 09.30", { exact: false });
    const seatRow = screen.getByTestId("life-study-detail-row-seats");
    expect(seatRow).toHaveTextContent("6자리 남음", { exact: false });
    expect(seatRow).toHaveTextContent("정원 24명", { exact: false });
    expect(screen.getByText("팀장")).toBeTruthy();
    expect(screen.getByText("김팀장")).toBeTruthy();
    expect(screen.getByText("박귀원")).toBeTruthy();
  });

  it("shows an error instead of an empty curriculum when the cohort detail fails", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({
      id: "life-overview-open-1",
      cohortId: "cohort-1",
    });
    jest
      .spyOn(lifeStudyService, "fetchLifeStudyCohortDetail")
      .mockRejectedValue(new Error("INVALID_RESPONSE"));
    renderWithClient(<LifeStudyDetailScreen />);

    expect(
      await screen.findByTestId("life-study-curriculum-error"),
    ).toBeTruthy();
    expect(screen.queryByText("등록된 커리큘럼이 없어요")).toBeNull();
  });

  it("renders the direct life study screen", async () => {
    jest.mocked(router.push).mockClear();
    renderWithClient(<LifeStudyScreen />);

    expect(screen.getByText("말씀으로 배우고 삶으로 자라가요")).toBeTruthy();
    expect(await screen.findByText("필수 과정")).toBeTruthy();
    expect(screen.getByText("신청 가능")).toBeTruthy();
    expect(screen.getByText("전체 과정")).toBeTruthy();
    expect(screen.getByText("내 수강")).toBeTruthy();
    // 필수 과정 진행 카드는 전체 과정에만 둔다
    expect(screen.queryByTestId("life-study-path")).toBeNull();
    expect(screen.getByText("07.05 마감")).toBeTruthy();
    expect(screen.getByText("6자리 남음")).toBeTruthy();
    expect(screen.getByTestId("life-study-section-required")).toBeTruthy();
    expect(screen.queryByTestId("life-study-section-optional")).toBeNull();
    expect(screen.queryByText("수강 기준")).toBeNull();
    expect(screen.queryByText("중보기도")).toBeNull();

    fireEvent.press(screen.getByTestId("life-study-segment-all"));
    expect(await screen.findByTestId("life-study-path")).toBeTruthy();
    expect(screen.queryByText("수강 내역")).toBeNull();
  });

  it("switches life study segments to all courses and my courses", async () => {
    renderWithClient(<LifeStudyScreen />);
    await screen.findByTestId("life-study-open-list");

    fireEvent.press(screen.getByTestId("life-study-segment-all"));
    expect(await screen.findByTestId("life-study-all-list")).toBeTruthy();
    // 전체 과정은 줄마다 오른쪽 상태 배지(수료 / N기 모집 중 / 모집 전)
    expect(
      within(screen.getByTestId("life-study-all-list")).getAllByText("수료")
        .length,
    ).toBeGreaterThan(0);

    fireEvent.press(screen.getByTestId("life-study-segment-mine"));
    expect(await screen.findByTestId("life-study-mine-list")).toBeTruthy();
    // 수강 중이 없으면 신청 중이 먼저 골라진다
    expect(screen.getByTestId("life-study-mine-summary")).toBeTruthy();
    expect(
      screen.getByTestId("life-study-mine-section-applications"),
    ).toBeTruthy();
    expect(screen.getByText(/새가족의 삶$/)).toBeTruthy();
    expect(screen.getByText("07.08 개강")).toBeTruthy();
    expect(screen.queryByText("2026.02.15 수료 · 출석 12 / 13회")).toBeNull();

    fireEvent.press(screen.getByTestId("life-study-mine-summary-completed"));
    expect(screen.getByText("2026.02.15 수료 · 출석 12 / 13회")).toBeTruthy();
    // 0개인 칸도 누를 수 있고, 짧은 안내 한 줄만 보인다
    fireEvent.press(screen.getByTestId("life-study-mine-summary-ongoing"));
    expect(screen.getByText("수강 중인 과정이 없어요")).toBeTruthy();
    fireEvent.press(screen.getByTestId("life-study-mine-summary-applications"));

    // 신청이 끝난 기수도 강사·장소·정원을 보이도록 기수 ID 를 함께 넘긴다
    jest.mocked(router.push).mockClear();
    fireEvent.press(screen.getByText(/새가족의 삶$/));
    expect(router.push).toHaveBeenCalledWith("/life-study/4?cohortId=9");
  });

  it("담당 기수 카드는 일정 줄·신청 인원 막대와 출석체크 버튼을 보인다", async () => {
    jest
      .spyOn(lifeStudyService, "fetchManagedLifeStudyCohorts")
      .mockResolvedValue([
        {
          id: "4",
          cohortId: "9",
          cohortNumber: 3,
          title: "새가족의 삶",
          kind: "required",
          weekCount: 8,
          yoil: 6,
          lifeStudyDate: "2026-11-07",
          instructorName: "",
          summary: "",
          capacity: 30,
          enrolledCount: 23,
        },
      ]);
    jest.mocked(router.push).mockClear();
    renderWithClient(<LifeStudyScreen />);
    await screen.findByTestId("life-study-open-list");
    fireEvent.press(screen.getByTestId("life-study-segment-mine"));

    expect(await screen.findByText("내가 담당하는 기수")).toBeTruthy();
    expect(screen.getByTestId("life-study-managed-9")).toHaveTextContent(
      "3기 새가족의 삶",
      { exact: false },
    );
    expect(screen.queryByText("담당")).toBeNull();
    expect(
      screen.getByTestId("life-study-managed-9-schedule"),
    ).toHaveTextContent("매주 토 · 11.07 ~ 12.26");
    expect(screen.getByTestId("life-study-managed-9-seats")).toHaveTextContent(
      "23 / 30명 신청",
      { exact: false },
    );

    fireEvent.press(screen.getByTestId("life-study-managed-9-attendance"));
    expect(router.push).toHaveBeenCalledWith({
      pathname: "/life-study/attendance",
      params: { cohortId: "9", title: "새가족의 삶 · 3기" },
    });
  });

  it("shows two open cohorts of the same course without a duplicate key warning", async () => {
    const openCohort = {
      id: "4",
      title: "생명의 삶",
      kind: "required" as const,
      weekCount: 13,
      instructorName: "박귀원",
      summary: "신앙의 근본을 바로 세우는 가장 기본 과정",
      applicationPeriod: "6.24 ~ 7.05",
      capacity: 24,
      enrolledCount: 18,
    };
    jest
      .spyOn(lifeStudyService, "fetchLifeStudyOverview")
      .mockResolvedValueOnce({
        path: {
          completedRequired: 1,
          totalRequired: 5,
          nextRecommendation: "생명언어의 삶",
          eligibility: "생명의 삶 이후 가능",
        },
        openCourses: [
          { ...openCohort, cohortId: "1", cohortNumber: 1 },
          { ...openCohort, cohortId: "2", cohortNumber: 2 },
        ],
        courses: [],
      });
    const consoleError = jest.spyOn(console, "error");

    renderWithClient(<LifeStudyScreen />);
    await screen.findByTestId("life-study-open-list");

    expect(screen.getByText("1기 생명의 삶")).toBeTruthy();
    expect(screen.getByText("2기 생명의 삶")).toBeTruthy();
    expect(
      consoleError.mock.calls.some((args) =>
        String(args[0]).includes("same key"),
      ),
    ).toBe(false);
    consoleError.mockRestore();
  });

  it("opens a life study course", async () => {
    jest.mocked(router.push).mockClear();
    renderWithClient(<LifeStudyScreen />);
    await screen.findByTestId("life-study-open-list");

    fireEvent.press(screen.getAllByText("생명의 삶")[0]);
    expect(router.push).toHaveBeenCalledWith(
      "/life-study/life-overview-open-1",
    );
  });

  it("renders the life study apply screen without year, part, or faith inputs", () => {
    renderWithClient(<LifeStudyApplyScreenRoute />);

    expect(screen.getByText("수강 신청")).toBeTruthy();
    expect(screen.getByText("동의하고 신청하기")).toBeTruthy();
    expect(screen.queryByText("생년")).toBeNull();
    expect(screen.queryByText("소속 부서")).toBeNull();
    expect(screen.queryByText("신앙 연차")).toBeNull();
  });

  it("requires only the promise and applies with an empty body", async () => {
    jest.mocked(useRouter).mockReturnValue({
      back: jest.fn(),
      dismissTo: jest.fn(),
    } as never);
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ cohortId: "life-overview-open-1" });
    const apply = jest
      .spyOn(lifeStudyService, "applyLifeStudyCohort")
      .mockResolvedValue(1);
    renderWithClient(<LifeStudyApplyScreenRoute />);

    expect(await screen.findByText("생명의 삶")).toBeTruthy();
    // 약속 전에도 버튼은 눌리고, 누르면 이유가 동의 칸 바로 아래에 보인다
    expect(screen.getByText("약속에 체크하면 신청할 수 있어요")).toBeTruthy();
    fireEvent.press(screen.getByTestId("life-study-apply"));
    expect(apply).not.toHaveBeenCalled();
    expect(screen.getByText("수강 약속에 체크해주세요")).toBeTruthy();

    fireEvent.press(screen.getByText("수강 약속에 동의합니다"));
    expect(screen.queryByText("수강 약속에 체크해주세요")).toBeNull();
    fireEvent.press(screen.getByTestId("life-study-apply"));
    await waitFor(() => expect(apply).toHaveBeenCalledTimes(1));
    expect(apply.mock.calls[0]?.[1]).toEqual({});
  });

  it("returns to the detail with a toast flag after applying", async () => {
    const dismissTo = jest.fn();
    jest.mocked(useRouter).mockReturnValue({
      back: jest.fn(),
      dismissTo,
    } as never);
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ cohortId: "life-overview-open-1" });
    jest.spyOn(lifeStudyService, "applyLifeStudyCohort").mockResolvedValue(1);
    renderWithClient(<LifeStudyApplyScreenRoute />);

    expect(await screen.findByText("06.24 ~ 07.05")).toBeTruthy();
    expect(screen.getByText("18 / 24명")).toBeTruthy();
    fireEvent.press(screen.getByText("수강 약속에 동의합니다"));
    fireEvent.press(screen.getByTestId("life-study-apply"));

    await waitFor(() =>
      expect(dismissTo).toHaveBeenCalledWith({
        pathname: "/life-study/[id]",
        params: {
          id: "life-overview-open-1",
          cohortId: "life-overview-open-1",
          applied: "1",
        },
      }),
    );
  });

  it("shows the deadline, seats and the applied toast on the detail", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({
      id: "life-overview-open-1",
      applied: "1",
    });
    renderWithClient(<LifeStudyDetailScreen />);

    expect(
      await screen.findByTestId("life-study-detail-row-schedule"),
    ).toHaveTextContent("매주 수 · 13주", { exact: false });
    expect(screen.getByTestId("life-study-detail-meta")).toHaveTextContent(
      /13주/,
    );
    // 아래 신청 바 왼쪽에 마감일과 남은 자리
    expect(screen.getByTestId("life-study-detail-deadline")).toHaveTextContent(
      "07.05 마감",
      { exact: false },
    );
    expect(screen.getByTestId("life-study-detail-deadline")).toHaveTextContent(
      "6자리 남음",
      { exact: false },
    );
    expect(screen.getByText("수강 신청했어요")).toBeTruthy();
  });

  it("커리큘럼은 3주까지 보이고 주차를 두 번 쓰지 않으며, 팀장은 상단 바에서 출석체크로 간다", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({
      back: jest.fn(),
      push,
      setParams: jest.fn(),
    } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({
      id: "life-overview-open-1",
    });
    jest
      .spyOn(lifeStudyService, "fetchLifeStudyCourseLessons")
      .mockResolvedValue(
        [1, 2, 3, 4, 5].map((week) => ({
          id: week,
          lessonName: `${week}주 - 수업${week}`,
          orderNum: week,
        })),
      );
    jest
      .spyOn(lifeStudyService, "fetchLifeStudyCohortDetail")
      .mockResolvedValue({
        id: 1,
        lifeStudyId: 1,
        lifeStudyName: "생명의 삶",
        weekCount: 13,
        applied: false,
        canManageAttendance: true,
        lessons: [],
      });
    renderWithClient(<LifeStudyDetailScreen />);

    expect(await screen.findByText("수업1")).toBeTruthy();
    expect(screen.queryByText("1주 - 수업1")).toBeNull();
    expect(screen.getByText("수업3")).toBeTruthy();
    expect(screen.queryByText("수업4")).toBeNull();
    fireEvent.press(screen.getByTestId("life-study-curriculum-toggle"));
    expect(screen.getByText("수업5")).toBeTruthy();

    // 출석을 맡은 사람은 아래 버튼 자리에 신청 대신 출석체크만 있다
    expect(
      await screen.findByTestId("life-study-detail-attendance"),
    ).toBeTruthy();
    expect(screen.queryByTestId("life-study-detail-bottom-bar")).toBeNull();
    expect(screen.queryByText("수강 신청하기")).toBeNull();
    fireEvent.press(screen.getByTestId("life-study-detail-attendance"));
    expect(push).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: "/life-study/attendance" }),
    );
  });

  it("마이페이지 스택에서 연 과정 소개는 출석체크·신청 뒤 이동도 /mypage 아래에 쌓는다", async () => {
    jest
      .mocked(usePathname)
      .mockReturnValue("/mypage/life-study/life-overview-open-1");
    try {
      const push = jest.fn();
      jest.mocked(useRouter).mockReturnValue({
        back: jest.fn(),
        push,
        setParams: jest.fn(),
      } as never);
      jest.mocked(useLocalSearchParams).mockReturnValue({
        id: "life-overview-open-1",
      });
      jest
        .spyOn(lifeStudyService, "fetchLifeStudyCohortDetail")
        .mockResolvedValue({
          id: 1,
          lifeStudyId: 1,
          lifeStudyName: "생명의 삶",
          weekCount: 13,
          applied: false,
          canManageAttendance: true,
          lessons: [],
        });
      const detail = renderWithClient(<LifeStudyDetailScreen />);
      fireEvent.press(
        await screen.findByTestId("life-study-detail-attendance"),
      );
      expect(push).toHaveBeenCalledWith(
        expect.objectContaining({ pathname: "/mypage/life-study/attendance" }),
      );
      detail.unmount();

      const dismissTo = jest.fn();
      jest.mocked(useRouter).mockReturnValue({
        back: jest.fn(),
        dismissTo,
      } as never);
      jest
        .mocked(useLocalSearchParams)
        .mockReturnValue({ cohortId: "life-overview-open-1" });
      jest.spyOn(lifeStudyService, "applyLifeStudyCohort").mockResolvedValue(1);
      renderWithClient(<LifeStudyApplyScreenRoute />);
      expect(await screen.findByText("06.24 ~ 07.05")).toBeTruthy();
      fireEvent.press(screen.getByText("수강 약속에 동의합니다"));
      fireEvent.press(screen.getByTestId("life-study-apply"));
      await waitFor(() =>
        expect(dismissTo).toHaveBeenCalledWith(
          expect.objectContaining({ pathname: "/mypage/life-study/[id]" }),
        ),
      );
    } finally {
      jest.mocked(usePathname).mockReturnValue("/");
    }
  });

  it("내 수강의 수강 중 기수로 열면 신청 버튼 대신 내 수강 정보를 보인다", async () => {
    jest
      .spyOn(mypageService, "fetchMyPageActivityLifeStudies")
      .mockResolvedValue({
        completionCount: 0,
        applications: [],
        ongoing: [
          {
            cohortId: 7,
            lifeStudyId: 1,
            name: "생명의 삶",
            cohortNumber: 12,
            period: "2026.07.08 ~ 2026.09.30",
            progress: 40,
            week: "5주차",
            status: null,
            nextClass: "2026-08-05",
            attendCount: 4,
            totalClassCount: 13,
          },
        ],
        completed: [],
      });
    jest.mocked(useLocalSearchParams).mockReturnValue({
      id: "life-overview-open-1",
      cohortId: "7",
    });
    renderWithClient(<LifeStudyDetailScreen />);

    // 카드: "수강 중" 배지와 진도 막대·주차·출석, 다음 수업 줄
    expect(await screen.findByText("수강 중")).toBeTruthy();
    const mine = screen.getByTestId("life-study-detail-mine");
    expect(mine).toHaveTextContent("5주차", { exact: false });
    expect(mine).toHaveTextContent("출석 4 / 13회", { exact: false });
    expect(screen.getByTestId("life-study-detail-mine-progress")).toBeTruthy();
    expect(screen.getByTestId("life-study-detail-row-next")).toHaveTextContent(
      "다음 수업 08.05 (수)",
      { exact: false },
    );
    // 수강 중이면 남은 자리·마감 줄을 두지 않는다
    expect(screen.queryByTestId("life-study-detail-row-seats")).toBeNull();
    expect(screen.queryByTestId("life-study-detail-row-deadline")).toBeNull();
    expect(screen.queryByTestId("life-study-detail-bottom-bar")).toBeNull();
    expect(screen.queryByText("이미 수강 신청한 과정이에요")).toBeNull();
    expect(screen.queryByText("6자리 남음")).toBeNull();
  });

  it("내가 맡은(담당) 기수로 열면 모집 중이어도 신청 버튼을 두지 않는다", async () => {
    jest
      .spyOn(lifeStudyService, "fetchManagedLifeStudyCohorts")
      .mockResolvedValue([
        {
          id: "life-overview-open-1",
          cohortId: "7",
          title: "생명의 삶",
        } as never,
      ]);
    jest.mocked(useLocalSearchParams).mockReturnValue({
      id: "life-overview-open-1",
      cohortId: "7",
    });
    renderWithClient(<LifeStudyDetailScreen />);

    expect(await screen.findAllByText(/생명의 삶/)).toBeTruthy();
    await waitFor(() =>
      expect(lifeStudyService.fetchManagedLifeStudyCohorts).toHaveBeenCalled(),
    );
    // 담당 목록 응답이 화면에 반영된 뒤에 본다
    await act(async () => {});
    expect(screen.queryByTestId("life-study-detail-bottom-bar")).toBeNull();
  });

  it("담당 목록을 받는 동안은 신청 버튼을 숨기고, 담당이 아니면 받은 뒤 보인다", async () => {
    let resolveManaged: (value: never[]) => void = () => {};
    jest
      .spyOn(lifeStudyService, "fetchManagedLifeStudyCohorts")
      .mockReturnValue(
        new Promise((resolve) => {
          resolveManaged = resolve;
        }),
      );
    jest.mocked(useLocalSearchParams).mockReturnValue({
      id: "life-overview-open-1",
      cohortId: "7",
    });
    renderWithClient(<LifeStudyDetailScreen />);

    expect(await screen.findAllByText(/생명의 삶/)).toBeTruthy();
    expect(screen.queryByTestId("life-study-detail-bottom-bar")).toBeNull();

    await act(async () => resolveManaged([]));
    expect(
      await screen.findByTestId("life-study-detail-bottom-bar"),
    ).toBeTruthy();
  });

  it("같은 과정의 다른 기수를 수강 중이어도 모집 중 기수 과정 소개는 신청 버튼을 보인다", async () => {
    jest
      .spyOn(mypageService, "fetchMyPageActivityLifeStudies")
      .mockResolvedValue({
        completionCount: 0,
        applications: [],
        ongoing: [
          {
            cohortId: 5,
            lifeStudyId: "life-overview-open-1",
            name: "생명의 삶",
            cohortNumber: 11,
            period: null,
            progress: null,
            week: null,
            status: null,
            nextClass: null,
            attendCount: null,
            totalClassCount: null,
          },
        ],
        completed: [],
      } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({
      id: "life-overview-open-1",
    });
    renderWithClient(<LifeStudyDetailScreen />);

    expect(
      await screen.findByTestId("life-study-detail-row-seats"),
    ).toHaveTextContent("6자리 남음", { exact: false });
    expect(screen.getByTestId("life-study-detail-bottom-bar")).toBeTruthy();
    expect(screen.getByTestId("life-study-detail-hero")).toHaveTextContent(
      "모집 중",
      { exact: false },
    );
    expect(screen.queryByTestId("life-study-detail-mine")).toBeNull();
  });

  it("does not apply to another cohort when the requested cohort is not open", async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ cohortId: "closed-cohort" });
    renderWithClient(<LifeStudyApplyScreenRoute />);

    expect(await screen.findByText("신청할 수 없는 과정이에요")).toBeTruthy();
    expect(screen.queryByTestId("life-study-apply")).toBeNull();
  });

  it("applies to the requested cohort when another course id has the same number", async () => {
    jest.mocked(useRouter).mockReturnValue({
      back: jest.fn(),
      dismissTo: jest.fn(),
    } as never);
    const base = {
      kind: "required" as const,
      weekCount: 13,
      instructorName: "박귀원",
      summary: "",
    };
    jest
      .spyOn(lifeStudyService, "fetchLifeStudyOverview")
      .mockResolvedValueOnce({
        path: {
          completedRequired: 1,
          totalRequired: 5,
          nextRecommendation: "생명언어의 삶",
          eligibility: "생명의 삶 이후 가능",
        },
        // 생명의 삶 과정 번호(2)가 새로운 삶 기수 번호(2)와 같다.
        openCourses: [
          { ...base, id: "2", cohortId: "5", title: "생명의 삶" },
          { ...base, id: "7", cohortId: "2", title: "새로운 삶" },
        ],
        courses: [],
      });
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ cohortId: "2", courseId: "7" });
    const apply = jest
      .spyOn(lifeStudyService, "applyLifeStudyCohort")
      .mockResolvedValue(1);
    renderWithClient(<LifeStudyApplyScreenRoute />);

    expect(await screen.findByText("새로운 삶")).toBeTruthy();
    expect(screen.queryByText("생명의 삶")).toBeNull();
    fireEvent.press(screen.getByText("수강 약속에 동의합니다"));
    fireEvent.press(screen.getByTestId("life-study-apply"));
    await waitFor(() => expect(apply).toHaveBeenCalledTimes(1));
    expect(apply.mock.calls[0]?.[0]).toBe("2");
  });

  it("opens the course from the route id, not a cohort with the same number", async () => {
    const base = {
      kind: "required" as const,
      weekCount: 13,
      instructorName: "박귀원",
      summary: "",
    };
    jest
      .spyOn(lifeStudyService, "fetchLifeStudyOverview")
      .mockResolvedValueOnce({
        path: {
          completedRequired: 1,
          totalRequired: 5,
          nextRecommendation: "생명언어의 삶",
          eligibility: "생명의 삶 이후 가능",
        },
        // 새로운 삶 기수 번호(2)가 생명의 삶 과정 번호(2)와 같고, 목록 앞에 있다.
        openCourses: [
          { ...base, id: "7", cohortId: "2", title: "새로운 삶" },
          { ...base, id: "2", cohortId: "5", title: "생명의 삶" },
        ],
        courses: [],
      });
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: "2" });
    renderWithClient(<LifeStudyDetailScreen />);

    expect((await screen.findAllByText("생명의 삶")).length).toBeGreaterThan(0);
    expect(screen.queryByText("새로운 삶")).toBeNull();
  });
});
