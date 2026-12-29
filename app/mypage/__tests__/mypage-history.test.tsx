import { fireEvent, screen } from "@testing-library/react-native";
import { router, useRouter } from "expo-router";
import PrayerHistoryScreen from "../prayer-history";
import LifeStudyHistoryScreen from "../life-study-history";
import { renderWithClient } from "../../../src/test/renderWithClient";
import * as prayerService from "../../../src/services/prayerService";
import * as mypageService from "../../../src/services/mypageService";

describe("mypage history screens", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("renders prayer activity history in mypage stack", async () => {
    jest.spyOn(prayerService, "fetchMyPrayerHistory").mockResolvedValue([
      {
        cohortId: 15,
        cohortName: "월요일 오전 기도방",
        cohortYear: 2026,
        yoil: 1,
        timeSlot: "AM",
        memberRole: "MEMBER",
        joinedAt: "2026-01-04",
        leftAt: null,
        leaveReason: null,
        active: true,
      },
      {
        cohortId: 9,
        cohortName: null,
        cohortYear: 2025,
        yoil: 4,
        timeSlot: "PM",
        memberRole: "LEADER",
        joinedAt: "2025-03-02",
        leftAt: "2025-12-28",
        leaveReason: "기수 종료",
        active: false,
      },
    ]);
    renderWithClient(<PrayerHistoryScreen />);

    expect(screen.getByText("중보기도 활동")).toBeTruthy();
    expect(await screen.findByText("월요일 오전 기도방")).toBeTruthy();
    // 숫자 요약 카드 없이 지금 기도방을 강조 카드로 올린다.
    expect(screen.queryByText("참여 기도방")).toBeNull();
    expect(screen.getByText("지금 활동 중")).toBeTruthy();
    expect(screen.getByTestId("prayer-history-current")).toBeTruthy();
    expect(screen.getByText("지난 기도방")).toBeTruthy();
    // 날짜는 다른 화면과 같은 yyyy.MM.dd.
    expect(screen.getByText("2026.01.04 ~ 현재")).toBeTruthy();
    expect(screen.getByText("2025.03.02 ~ 2025.12.28")).toBeTruthy();
    expect(screen.getByText("목요일 오후 기도방")).toBeTruthy();
    expect(screen.getByText("팀장")).toBeTruthy();
    expect(screen.getByText("멤버")).toBeTruthy();
    expect(screen.getByText("종료 사유: 기수 종료")).toBeTruthy();
  });

  it("opens the current prayer room from the accent card", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    jest.spyOn(prayerService, "fetchMyPrayerHistory").mockResolvedValue([
      {
        cohortId: 15,
        cohortName: "월요일 오전 기도방",
        cohortYear: 2026,
        yoil: 1,
        timeSlot: "AM",
        memberRole: "MEMBER",
        joinedAt: "2026-01-04",
        leftAt: null,
        leaveReason: null,
        active: true,
      },
    ]);
    renderWithClient(<PrayerHistoryScreen />);

    fireEvent.press(await screen.findByTestId("prayer-history-open-15"));
    expect(push).toHaveBeenCalledWith({
      pathname: "/mypage/prayer/[id]",
      params: { id: "15" },
    });
  });

  it("shows an empty state when there is no prayer history", async () => {
    jest.spyOn(prayerService, "fetchMyPrayerHistory").mockResolvedValue([]);
    const router = {
      back: jest.fn(),
      canGoBack: () => true,
      push: jest.fn(),
      replace: jest.fn(),
    };
    jest.mocked(useRouter).mockReturnValue(router as never);
    renderWithClient(<PrayerHistoryScreen />);

    expect(await screen.findByTestId("prayer-history-empty")).toBeTruthy();
    // 기도 화면 위에 기도 화면을 또 쌓지 않는다
    fireEvent.press(screen.getByText("기도방 보러 가기"));
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("shows applied courses before they start", async () => {
    jest
      .spyOn(mypageService, "fetchMyPageActivityLifeStudies")
      .mockResolvedValue({
        completionCount: 0,
        applications: [
          {
            cohortId: 5,
            lifeStudyId: 2,
            name: "생명의 삶",
            cohortNumber: 7,
            startDate: "2027-01-10",
          },
        ],
        ongoing: [],
        completed: [],
      } as never);
    renderWithClient(<LifeStudyHistoryScreen />);

    expect(await screen.findByText("생명의 삶")).toBeTruthy();
    expect(screen.getAllByText("신청 중").length).toBeGreaterThan(0);
  });

  it("splits life study history into ongoing and completed", async () => {
    jest
      .spyOn(mypageService, "fetchMyPageActivityLifeStudies")
      .mockResolvedValue({
        completionCount: 1,
        applications: [],
        ongoing: [
          {
            cohortId: 3,
            lifeStudyId: 1,
            name: "새가족의 삶",
            cohortNumber: 12,
            period: "2026.09.01 ~ 2026.11.30",
            progress: null,
            week: null,
            status: null,
            nextClass: null,
            attendCount: null,
            totalClassCount: null,
          },
        ],
        completed: [
          {
            lifeStudyId: 2,
            name: "말씀통독의 삶",
            cohortId: 1,
            cohortNumber: 8,
            status: null,
            completedAt: "2026.02.15",
            attendCount: null,
            totalClassCount: null,
          },
        ],
      });
    renderWithClient(<LifeStudyHistoryScreen />);

    expect(screen.getByText("삶공부 수강 내역")).toBeTruthy();
    expect(await screen.findByText("새가족의 삶")).toBeTruthy();
    expect(screen.getByText("12기 · 2026.09.01 ~ 2026.11.30")).toBeTruthy();
    expect(screen.getByText("수강중")).toBeTruthy();
    expect(screen.getByText("말씀통독의 삶")).toBeTruthy();
    expect(screen.getByText("8기 · 2026.02.15 수료")).toBeTruthy();
    expect(screen.getByText("수강 중 · 1")).toBeTruthy();
    expect(screen.getByText("수료 · 1")).toBeTruthy();

    // 과정 줄을 누르면 그 기수의 과정 소개로 간다(삶공부 탭 '내 수강' 카드와 같은 주소)
    jest.mocked(router.push).mockClear();
    fireEvent.press(
      screen.getByLabelText("새가족의 삶, 수강중, 과정 소개 보기"),
    );
    expect(router.push).toHaveBeenCalledWith("/mypage/life-study/1?cohortId=3");
    fireEvent.press(screen.getByTestId("life-study-history-row-completed-1"));
    expect(router.push).toHaveBeenCalledWith("/mypage/life-study/2?cohortId=1");
  });

  it("shrinks an empty group to a one-line box with a browse action", async () => {
    jest
      .spyOn(mypageService, "fetchMyPageActivityLifeStudies")
      .mockResolvedValue({
        completionCount: 0,
        applications: [],
        ongoing: [
          {
            cohortId: 3,
            lifeStudyId: 1,
            name: "새가족의 삶",
            cohortNumber: 12,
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
      });
    renderWithClient(<LifeStudyHistoryScreen />);

    expect(await screen.findByText("새가족의 삶")).toBeTruthy();
    expect(screen.getByText("아직 수료한 과정이 없어요.")).toBeTruthy();
    fireEvent.press(
      screen.getByTestId("life-study-history-completed-empty-action"),
    );
    expect(router.push).toHaveBeenCalledWith("/life-study");
  });

  it("shows an empty state when there is no life study history", async () => {
    jest
      .spyOn(mypageService, "fetchMyPageActivityLifeStudies")
      .mockResolvedValue({
        completionCount: 0,
        applications: [],
        ongoing: [],
        completed: [],
      });
    renderWithClient(<LifeStudyHistoryScreen />);

    expect(await screen.findByTestId("life-study-history-empty")).toBeTruthy();
    // 할 일 버튼은 빈 화면(Empty) 안에 있다.
    fireEvent.press(screen.getByTestId("life-study-history-empty-action"));
    expect(router.push).toHaveBeenCalledWith("/life-study");
  });
});
