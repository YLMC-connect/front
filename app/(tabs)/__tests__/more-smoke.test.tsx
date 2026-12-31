import { fireEvent, screen } from "@testing-library/react-native";
import { useRouter } from "expo-router";
import MoreScreen from "../more";
import {
  lifeStudyCardState,
  prayerCardState,
} from "../../../src/components/more/moreCardText";
import * as mypageService from "../../../src/services/mypageService";
import * as prayerService from "../../../src/services/prayerService";
import { mockTabServices } from "../../../src/test/mockTabServices";
import { renderWithClient } from "../../../src/test/renderWithClient";
import { useAuthStore } from "../../../src/store/authStore";
import type { PrayerOverviewRoom } from "../../../src/types/prayer";

const room = (over: Partial<PrayerOverviewRoom>): PrayerOverviewRoom => ({
  id: "r1",
  weekday: "mon",
  period: "morning",
  memberCount: 10,
  completedCount: 6,
  status: "joined",
  ...over,
});

const ongoing = (
  name: string,
  nextClass: string | null,
  week: string | null = null,
) => ({
  cohortId: name,
  lifeStudyId: 1,
  name,
  cohortNumber: 3,
  period: null,
  progress: null,
  week,
  status: "ONGOING",
  nextClass,
  attendCount: null,
  totalClassCount: null,
});

describe("더보기 화면", () => {
  beforeEach(mockTabServices);
  afterEach(() => jest.restoreAllMocks());

  it("이름은 내 정보, 카드는 각 화면을 열고 내 상황을 보인다", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    useAuthStore
      .getState()
      .setAuthenticated({ id: "member-001", name: "홍길동", role: "USER" });
    renderWithClient(<MoreScreen />);

    expect(await screen.findByText("월요일 오전 기도방")).toBeTruthy();
    expect(screen.getByText("67%")).toBeTruthy();
    expect(await screen.findByText(/새가족의 삶/)).toBeTruthy();
    expect(screen.getByText("신청 중")).toBeTruthy();
    expect(screen.getByText("07.08 개강")).toBeTruthy();

    expect(screen.getByText("기도방 보기")).toBeTruthy();
    expect(screen.getByText("과정 보기")).toBeTruthy();

    fireEvent.press(screen.getByLabelText("홍길동, 내 정보"));
    expect(push).toHaveBeenLastCalledWith("/mypage");
    fireEvent.press(screen.getByTestId("more-prayer"));
    expect(push).toHaveBeenLastCalledWith("/prayer");
    fireEvent.press(screen.getByTestId("more-life-study"));
    expect(push).toHaveBeenLastCalledWith("/life-study");

    // 내 정보와 홈에서 여는 화면은 여기에 다시 두지 않는다.
    for (const label of ["활동 내역", "자주 묻는 질문", "새벽기도", "캘린더"]) {
      expect(screen.queryByText(label)).toBeNull();
    }
  });

  it("받는 동안에는 소개 문구 대신 카드 높이만큼 자리를 보인다", async () => {
    renderWithClient(<MoreScreen />);

    expect(screen.getByTestId("more-prayer-loading")).toBeTruthy();
    expect(screen.getByTestId("more-life-study-loading")).toBeTruthy();
    expect(screen.queryByText("기도방에서 함께 기도해요")).toBeNull();

    expect(await screen.findByText("월요일 오전 기도방")).toBeTruthy();
    expect(await screen.findByText(/새가족의 삶/)).toBeTruthy();
    expect(screen.queryByTestId("more-prayer-loading")).toBeNull();
    expect(screen.queryByTestId("more-life-study-loading")).toBeNull();
  });

  it("자료를 못 받아도 소개 문구와 함께 화면을 열 수 있다", async () => {
    jest
      .spyOn(prayerService, "fetchPrayerOverview")
      .mockRejectedValue(new Error("fail"));
    jest
      .spyOn(mypageService, "fetchMyPageActivityLifeStudies")
      .mockRejectedValue(new Error("fail"));
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    renderWithClient(<MoreScreen />);

    expect(await screen.findByText("기도방에서 함께 기도해요")).toBeTruthy();
    expect(screen.queryByTestId("more-prayer-progress")).toBeNull();
    fireEvent.press(screen.getByTestId("more-prayer"));
    expect(push).toHaveBeenCalledWith("/prayer");
  });

  it("기도 카드는 참여 중인 방을 먼저, 없으면 승인 대기를 보인다", () => {
    expect(prayerCardState({ rooms: [room({})], requests: [] })).toEqual({
      line: "월요일 오전 기도방",
      rate: 60,
    });
    expect(
      prayerCardState({
        rooms: [room({}), room({ id: "r2", weekday: "thu" })],
        requests: [],
      }),
    ).toEqual({ line: "월요일 오전 기도방 외 1개", rate: undefined });
    expect(
      prayerCardState({ rooms: [room({ status: "pending" })], requests: [] })
        .line,
    ).toBe("월요일 오전 기도방 · 승인 대기 중");
    expect(prayerCardState({ rooms: [], requests: [] })).toEqual({
      line: "아직 참여 중인 기도방이 없어요",
    });
    expect(prayerCardState(undefined).line).toBe("기도방에서 함께 기도해요");
    // 기도방 목록만 못 받았으면 없다고 하지 않는다
    expect(
      prayerCardState({ rooms: [], requests: [], roomsFailed: true }).line,
    ).toBe("기도방에서 함께 기도해요");
  });

  it("삶공부 카드는 과정마다 주차·진도·다음 수업을 두 개까지 보인다", () => {
    const today = new Date(2026, 11, 29);
    const state = (...rows: ReturnType<typeof ongoing>[]) =>
      lifeStudyCardState(
        { completionCount: 0, applications: [], ongoing: rows, completed: [] },
        today,
      );
    const two = state(
      ongoing("새로운 삶", "2027-01-02", "3/12주차"),
      // 지난 수업 날짜는 보이지 않는다
      ongoing("생명의 삶", "2026-12-01"),
    );
    expect(two.line).toBeUndefined();
    expect(two.rows[0]).toMatchObject({
      cohort: "3기",
      name: "새로운 삶",
      progress: 25,
      left: "3 / 12주차",
      right: "다음 수업 01.02 (토)",
    });
    expect(two.rows[1]).toMatchObject({ left: "수강 중", right: undefined });

    const three = state(
      ongoing("가", null),
      ongoing("나", null),
      ongoing("다", null),
    );
    expect(three.rows).toHaveLength(2);
    expect(three.line).toBe("과정 1개 더 있어요");
    // 신청한 과정이 없는 것과 아직 모르는 것을 구분한다
    expect(state()).toEqual({ rows: [], line: "아직 신청한 과정이 없어요" });
    // 수료한 과정만 있으면 신청한 적이 없다고 하지 않는다
    expect(
      lifeStudyCardState({
        completionCount: 1,
        applications: [],
        ongoing: [],
        completed: [{ ...ongoing("가", null), completedAt: null }],
      }),
    ).toEqual({ rows: [], line: "지금 수강 중인 과정이 없어요" });
    expect(lifeStudyCardState(undefined, today).line).toBe(
      "말씀으로 배우고 삶으로 자라가요",
    );
  });
});
