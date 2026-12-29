import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import {
  router,
  useIsFocused,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import { Alert } from "react-native";
import PrayerDetailScreen from "../../prayer/[id]";
import PrayerApplyScreenRoute from "../../prayer/apply";
import PrayerScreen from "../../prayer";
import PrayerRequestScreenRoute from "../../prayer/request";
import { ApiError } from "../../../src/lib/apiClient";
import { renderWithClient } from "../../../src/test/renderWithClient";
import * as memberHooks from "../../../src/hooks/useMember";
import * as prayerService from "../../../src/services/prayerService";

// 창 닫힘 막기(usePreventRemove)는 네비게이터가 있어야 돌아서 화면 테스트에선 비워 둔다.
import { mockTabServices } from "../../../src/test/mockTabServices";

jest.mock("expo-router/react-navigation", () => ({
  usePreventRemove: jest.fn(),
}));

describe("prayer smoke screens", () => {
  beforeEach(mockTabServices);

  it("renders the prayer detail screen in empty state", async () => {
    renderWithClient(<PrayerDetailScreen />);

    // 받기 전에는 빈 화면 대신 자리 상자를 보인다
    expect(screen.getByTestId("prayer-detail-skeleton")).toBeTruthy();
    expect(screen.queryByText("기도할 제목이 없어요")).toBeNull();

    expect(await screen.findByText("기도할 제목이 없어요")).toBeTruthy();
    expect(screen.getByText("기도방")).toBeTruthy();
    expect(screen.queryByText("월요일 오전 기도방")).toBeNull();
    expect(screen.queryByText("참여중")).toBeNull();
    expect(
      screen.getByText("새 기도제목이 승인되면 여기에 보여요."),
    ).toBeTruthy();

    // Switch to answers tab
    jest
      .spyOn(prayerService, "fetchPrayerAnswerPage")
      .mockResolvedValueOnce({ content: [], nextCursor: null, hasNext: false });
    fireEvent.press(screen.getByRole("tab", { name: "응답" }));
    expect(
      await screen.findByText("응답완료된 기도제목이 없어요"),
    ).toBeTruthy();

    // Switch to status tab
    fireEvent.press(screen.getByRole("tab", { name: "현황" }));
    expect(screen.getByText("기도 현황")).toBeTruthy();
    expect(screen.getByText("기도 완료한 성도")).toBeTruthy();
    expect(screen.getByText("기도 완료 현황이 없어요")).toBeTruthy();
  });

  it("shows an error with retry instead of an empty list when the prayer topic board fails", async () => {
    jest
      .spyOn(prayerService, "fetchPrayerTopicBoard")
      .mockRejectedValueOnce(new Error("INVALID_RESPONSE"));
    renderWithClient(<PrayerDetailScreen />);

    expect(
      await screen.findByText(
        "기도제목을 불러오지 못했어요. 다시 시도해주세요.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText("기도할 제목이 없어요")).toBeNull();
  });

  it("shows an error with retry instead of an empty status when the prayer status fails", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: "1" });
    jest
      .spyOn(prayerService, "fetchPrayerCohortStatus")
      .mockRejectedValue(new Error("INVALID_RESPONSE"));
    renderWithClient(<PrayerDetailScreen />);

    fireEvent.press(screen.getByRole("tab", { name: "현황" }));
    expect(await screen.findByTestId("prayer-status-error")).toBeTruthy();
    expect(screen.getByText("불러오지 못했어요")).toBeTruthy();
    expect(screen.getByRole("button", { name: "다시 시도" })).toBeTruthy();
    expect(screen.queryByText("기도 완료 현황이 없어요")).toBeNull();
  });

  it("renders the prayer detail screen with topics and completion toggle", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: "1" });
    jest.spyOn(prayerService, "fetchPrayerCohortStatus").mockResolvedValueOnce({
      cohortId: 1,
      cohortName: "화요일 오후 기도방",
      yoil: 2,
      timeSlot: "PM",
      weekStartDate: "2026-10-26",
      scheduledDate: "2026-10-27",
      myCompleted: false,
      canComplete: true,
      completedCount: 3,
      notCompletedCount: 1,
      totalMembers: 4,
      completionRate: 75,
      completed: [
        {
          userId: "1",
          userName: "김은혜",
          memberRole: "MEMBER",
          completionId: 10,
          completedAt: "2026-10-27T10:00:00Z",
          likeCount: 0,
          liked: false,
        },
      ],
      notCompleted: [
        {
          userId: "2",
          userName: "한수연",
          memberRole: "MEMBER",
          completionId: null,
          completedAt: null,
          likeCount: 0,
          liked: false,
        },
      ],
    });
    jest.spyOn(prayerService, "fetchPrayerTopicBoard").mockResolvedValue({
      emergency: [
        {
          id: 1,
          categoryId: 1,
          categoryName: "건강",
          title: "긴급 수술 회복",
          content: "회복을 위해 기도 부탁드립니다.",
          status: "OPEN",
          rejectReason: null,
          writerName: "이성도",
          mine: false,
          emergency: true,
          emergencyEndAt: null,
          answerContent: null,
          answeredAt: null,
          receivedAt: null,
          createdAt: "2026-10-28",
        },
      ],
      ongoing: [
        {
          id: 2,
          categoryId: 2,
          categoryName: "진로",
          title: "새로운 자리 적응",
          content: "진행 중인 기도제목입니다.",
          status: "OPEN",
          rejectReason: null,
          writerName: "박성도",
          mine: false,
          emergency: false,
          emergencyEndAt: null,
          answerContent: null,
          answeredAt: null,
          receivedAt: "2026-10-20",
          createdAt: "2026-10-28",
        },
        {
          id: 4,
          categoryId: 1,
          categoryName: "건강",
          title: "어머니 회복",
          content: "수술 후 회복을 위해",
          status: "OPEN",
          rejectReason: null,
          writerName: "정성도",
          mine: false,
          emergency: false,
          emergencyEndAt: null,
          answerContent: null,
          answeredAt: null,
          receivedAt: null,
          createdAt: "2026-10-27",
        },
      ],
      recentAnswers: [
        {
          id: 3,
          categoryId: 3,
          categoryName: "직장",
          title: "취업 응답 감사",
          content: "새로운 부서로 발령받아 적응 중입니다.",
          status: "ANSWERED",
          rejectReason: null,
          writerName: "최성도",
          mine: false,
          emergency: false,
          emergencyEndAt: null,
          answerContent:
            "첫 주를 잘 마쳤고 팀 안에서 좋은 도움을 받고 있습니다.",
          answeredAt: "2026-10-28",
          receivedAt: null,
          createdAt: "2026-10-28",
        },
      ],
    });

    const defaultUseRouter = jest.mocked(useRouter).getMockImplementation();
    const routerPush = jest.fn();
    jest
      .mocked(useRouter)
      .mockReturnValue({ push: routerPush, back: jest.fn() } as never);
    renderWithClient(<PrayerDetailScreen />);

    expect(await screen.findByText("화요일 오후 기도방")).toBeTruthy();
    expect(screen.getByText("긴급 기도제목")).toBeTruthy();
    expect(screen.getByText("이번 주 기도 완료")).toBeTruthy();
    expect(screen.getByText("이번 주 완료 3명 / 4명")).toBeTruthy();
    expect(screen.getByText("긴급 1건")).toBeTruthy();
    // 요약: 남은 기도제목 수와 내 완료 상태(요일 상자는 제목과 겹쳐 뺐다)
    expect(screen.getByText(/^기도제목 \d+개$/)).toBeTruthy();
    expect(screen.getByText("완료 전")).toBeTruthy();
    expect(screen.queryByText("화")).toBeNull();
    // 기도 탭에는 응답을 두지 않는다(응답 탭에만)
    expect(screen.queryByText("최근 기도응답")).toBeNull();
    expect(screen.queryByText("함께 기도")).toBeNull();
    expect(screen.getAllByText(/10월 28일/).length).toBeGreaterThan(0);
    expect(screen.queryByText("오늘")).toBeNull();
    expect(screen.getByText("75%")).toBeTruthy();

    // BUG-32: 요약 카드는 함께 올라가고 탭 줄(자식 1번)만 고정
    expect(
      screen.getByTestId("prayer-detail-scroll").props.stickyHeaderIndices,
    ).toEqual([1]);
    // BUG-31: 진행 중 기도제목은 카테고리 이름순 소제목으로 묶인다
    expect(
      screen
        .getAllByTestId("prayer-category-header")
        .map((header) => header.props.children[0].props.children),
    ).toEqual(["건강", "진로"]);
    // 접수일(receivedAt)이 있으면 등록일 대신 보인다
    expect(screen.getAllByText(/10월 20일/).length).toBeGreaterThan(0);

    // Toggle prayer completion
    const completedStatus = {
      cohortId: 1,
      cohortName: "화요일 오후 기도방",
      yoil: 2,
      timeSlot: "PM",
      weekStartDate: "2026-10-26",
      scheduledDate: "2026-10-27",
      myCompleted: true,
      canComplete: true,
      completedCount: 4,
      notCompletedCount: 0,
      totalMembers: 4,
      completionRate: 100,
      completed: [
        {
          userId: "1",
          userName: "김은혜",
          memberRole: "MEMBER" as const,
          completionId: 10,
          completedAt: "2026-10-27T10:00:00Z",
          likeCount: 0,
          liked: false,
        },
      ],
      notCompleted: [
        {
          userId: "2",
          userName: "한수연",
          memberRole: "MEMBER" as const,
          completionId: null,
          completedAt: null,
          likeCount: 0,
          liked: false,
        },
      ],
    };
    jest
      .spyOn(prayerService, "completePrayerCohort")
      .mockResolvedValueOnce(completedStatus);
    jest
      .spyOn(prayerService, "fetchPrayerCohortStatus")
      .mockResolvedValueOnce(completedStatus);
    fireEvent.press(screen.getByText("이번 주 기도 완료"));
    expect(await screen.findByText("이번 주 기도 완료됨")).toBeTruthy();
    expect(screen.getByText("완료")).toBeTruthy();

    // Switch to answers tab: 최근 2주가 아니라 응답 전체를 탭 안에서 바로 보인다(따로 '전체 보기' 화면 없음)
    jest.spyOn(prayerService, "fetchPrayerAnswerPage").mockResolvedValueOnce({
      content: [
        {
          id: 3,
          categoryId: 3,
          categoryName: "직장",
          title: "취업 응답 감사",
          content: "새로운 부서로 발령받아 적응 중입니다.",
          status: "ANSWERED",
          rejectReason: null,
          writerName: "최성도",
          mine: false,
          anonymous: false,
          emergency: false,
          emergencyEndAt: null,
          answerContent:
            "첫 주를 잘 마쳤고 팀 안에서 좋은 도움을 받고 있습니다.",
          answeredAt: "2026-10-28",
          receivedAt: null,
          createdAt: "2026-10-28",
        },
      ],
      nextCursor: null,
      hasNext: false,
    });
    fireEvent.press(screen.getByRole("tab", { name: "응답" }));
    expect(await screen.findByText("직장 · 취업 응답 감사")).toBeTruthy();
    expect(
      screen.getByText(
        "첫 주를 잘 마쳤고 팀 안에서 좋은 도움을 받고 있습니다.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText("응답 전체 보기")).toBeNull();
    expect(routerPush).not.toHaveBeenCalled();

    // Switch to status tab
    fireEvent.press(screen.getByRole("tab", { name: "현황" }));
    expect(screen.getByText("기도 현황")).toBeTruthy();
    expect(screen.getByText("기도 완료한 성도")).toBeTruthy();
    expect(screen.getByText("김은혜")).toBeTruthy();
    expect(screen.getByText("아직 완료 전")).toBeTruthy();
    expect(screen.getByText("한수연")).toBeTruthy();

    if (defaultUseRouter) {
      jest.mocked(useRouter).mockImplementation(defaultUseRouter);
    }
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  // 기도방 상세를 열고 응답 탭으로 바꾼다(응답은 탭 안에서 전체를 이어 받는다)
  const renderAnswersTab = () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: "1" });
    jest.spyOn(prayerService, "fetchPrayerCohortStatus").mockResolvedValue({
      cohortId: 1,
      cohortName: "월요일 오전 기도방",
      yoil: 1,
      timeSlot: "AM",
      weekStartDate: null,
      scheduledDate: null,
      myCompleted: false,
      canComplete: true,
      completedCount: 0,
      notCompletedCount: 0,
      totalMembers: 0,
      completionRate: 0,
      completed: [],
      notCompleted: [],
    });
    jest
      .spyOn(prayerService, "fetchPrayerTopicBoard")
      .mockResolvedValue({ emergency: [], recentAnswers: [], ongoing: [] });
    renderWithClient(<PrayerDetailScreen />);
    fireEvent.press(screen.getByRole("tab", { name: "응답" }));
  };

  it("lists every answered prayer topic and loads the next page", async () => {
    const answered = (id: number, title: string) => ({
      id,
      categoryId: 1,
      categoryName: "감사",
      title,
      content: `${title} 내용`,
      status: "ANSWERED" as const,
      rejectReason: null,
      writerName: "익명",
      mine: false,
      anonymous: true,
      emergency: false,
      emergencyEndAt: null,
      answerContent: `${title} 응답`,
      answeredAt: "2026-11-20",
      receivedAt: null,
      createdAt: "2026-11-01",
    });
    const fetchPage = jest
      .spyOn(prayerService, "fetchPrayerAnswerPage")
      .mockResolvedValueOnce({
        content: [answered(9, "첫 응답")],
        nextCursor: 9,
        hasNext: true,
      })
      .mockResolvedValueOnce({
        content: [answered(4, "두번째 응답")],
        nextCursor: null,
        hasNext: false,
      });
    renderAnswersTab();

    // 응답 글이 맨 위, 원래 기도제목은 아래 회색 줄
    expect(await screen.findByText("첫 응답 응답")).toBeTruthy();
    expect(screen.getByText("익명 · 11월 20일 응답")).toBeTruthy();
    expect(screen.getByText("감사 · 첫 응답")).toBeTruthy();
    expect(screen.queryByText("응답완료")).toBeNull();
    // 끝에 가까워지면 다음 응답을 이어 받는다
    fireEvent.scroll(screen.getByTestId("prayer-detail-scroll"), {
      nativeEvent: {
        layoutMeasurement: { height: 800 },
        contentOffset: { y: 0 },
        contentSize: { height: 900 },
      },
    });

    expect(await screen.findByText("두번째 응답 응답")).toBeTruthy();
    expect(fetchPage).toHaveBeenNthCalledWith(2, { lastId: 9 });
  });

  it("shows an empty message when there is no answered prayer topic", async () => {
    jest
      .spyOn(prayerService, "fetchPrayerAnswerPage")
      .mockResolvedValue({ content: [], nextCursor: null, hasNext: false });
    renderAnswersTab();

    expect(
      await screen.findByText("응답완료된 기도제목이 없어요"),
    ).toBeTruthy();
  });

  it("reads the day from a monday room name and blocks completion when canComplete is false", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: "1" });
    jest.spyOn(prayerService, "fetchPrayerCohortStatus").mockResolvedValue({
      cohortId: 1,
      cohortName: "월요일 오전 기도방",
      yoil: 1,
      timeSlot: "AM",
      weekStartDate: null,
      scheduledDate: null,
      myCompleted: false,
      canComplete: false,
      completedCount: 0,
      notCompletedCount: 1,
      totalMembers: 1,
      completionRate: 0,
      completed: [],
      notCompleted: [],
    });
    jest.spyOn(prayerService, "fetchPrayerTopicBoard").mockResolvedValue({
      emergency: [],
      recentAnswers: [
        {
          id: 3,
          categoryId: 3,
          categoryName: "직장",
          title: "응답 본문 없음",
          content: "내용",
          status: "ANSWERED",
          rejectReason: null,
          writerName: null,
          mine: false,
          emergency: false,
          emergencyEndAt: null,
          answerContent: null,
          answeredAt: null,
          receivedAt: null,
          createdAt: null,
        },
      ],
      ongoing: [
        {
          id: 2,
          categoryId: 2,
          categoryName: "진로",
          title: "새로운 자리 적응",
          content: "진행 중인 기도제목입니다.",
          status: "OPEN",
          rejectReason: null,
          writerName: "박성도",
          mine: false,
          emergency: false,
          emergencyEndAt: null,
          answerContent: null,
          answeredAt: null,
          receivedAt: null,
          createdAt: null,
        },
      ],
    });

    renderWithClient(<PrayerDetailScreen />);

    expect(await screen.findByText("월요일 오전 기도방")).toBeTruthy();
    expect(screen.getByTestId("prayer-detail-complete-hint")).toBeTruthy();
    expect(
      screen.getByTestId("prayer-detail-complete").props.accessibilityState
        ?.disabled,
    ).toBe(true);
    expect(screen.queryByText("진행 중")).toBeNull();
    expect(screen.queryByText("기도에 응답해 주셨습니다.")).toBeNull();

    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("renders the direct prayer screen", async () => {
    jest.mocked(router.push).mockClear();
    renderWithClient(<PrayerScreen />);

    expect(screen.getByText("함께 기도하고 응답을 나눠요")).toBeTruthy();
    expect(await screen.findByText("내 기도방")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("내 기도방 전체보기"));
    expect(router.push).toHaveBeenCalledWith("/mypage/prayer-history");
    jest.mocked(router.push).mockClear();
    // 기도방은 세그먼트로 나눈다: 내 기도 / 기도방 신청
    expect(screen.getByTestId("prayer-segment-mine")).toBeTruthy();
    expect(screen.getByTestId("prayer-segment-apply")).toBeTruthy();
    // 진행 카드 없이 기도방 강조 카드 하나에 참여율. 완료 버튼은 기도방 상세에만 있다.
    expect(screen.queryByText("이번 주 기도 진행")).toBeNull();
    expect(
      screen.getByTestId("prayer-room-prayer-overview-room-mon-am-progress"),
    ).toBeTruthy();
    expect(screen.queryByTestId("prayer-room-complete")).toBeNull();
    expect(screen.queryByText("이번 주 기도 완료")).toBeNull();
    // 맨 아래 보조 버튼 대신 떠 있는 '기도 신청·작성' 메뉴
    expect(screen.queryByTestId("prayer-open-apply")).toBeNull();
    expect(screen.queryByTestId("prayer-write")).toBeNull();
    fireEvent.press(screen.getByLabelText("기도 신청 메뉴"));
    expect(screen.getByTestId("prayer-fab-backdrop")).toBeTruthy();
    fireEvent.press(screen.getByTestId("prayer-fab-backdrop"));
    expect(screen.queryByTestId("prayer-fab-backdrop")).toBeNull();

    fireEvent.press(screen.getByLabelText("기도 신청 메뉴"));
    fireEvent.press(screen.getByLabelText("기도제목 작성"));
    expect(router.push).toHaveBeenCalledWith("/modal/prayer-new");

    fireEvent.press(screen.getByLabelText("기도 신청 메뉴"));
    fireEvent.press(screen.getByTestId("prayer-fab-apply-item"));
    expect(router.push).toHaveBeenCalledWith("/prayer/apply");

    // 메뉴를 펼친 채 다른 탭에 갔다 오면 닫혀 있다
    fireEvent.press(screen.getByLabelText("기도 신청 메뉴"));
    expect(screen.getByTestId("prayer-fab-backdrop")).toBeTruthy();
    jest.mocked(useIsFocused).mockReturnValue(false);
    screen.rerender(<PrayerScreen />);
    jest.mocked(useIsFocused).mockReturnValue(true);
    screen.rerender(<PrayerScreen />);
    expect(screen.queryByTestId("prayer-fab-backdrop")).toBeNull();
    expect(
      screen.getByTestId("prayer-request-section-header-view-all-icon"),
    ).toBeTruthy();
    expect(screen.queryByText("삶공부")).toBeNull();
  });

  it("shows the prayer error message for the server code when completion fails in the room", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: "1" });
    jest.spyOn(prayerService, "fetchPrayerCohortStatus").mockResolvedValue({
      cohortId: 1,
      cohortName: "월요일 오전 기도방",
      yoil: 1,
      timeSlot: "AM",
      weekStartDate: null,
      scheduledDate: null,
      myCompleted: false,
      canComplete: true,
      completedCount: 0,
      notCompletedCount: 1,
      totalMembers: 1,
      completionRate: 0,
      completed: [],
      notCompleted: [],
    });
    jest.spyOn(prayerService, "completePrayerCohort").mockRejectedValueOnce(
      new ApiError({
        code: "PRY011",
        message: "server raw message",
        status: 409,
      }),
    );
    const alertSpy = jest.spyOn(Alert, "alert");
    renderWithClient(<PrayerDetailScreen />);

    expect(await screen.findByText("월요일 오전 기도방")).toBeTruthy();
    // 기도제목이 없어도 기도방 안에서 이번 주 완료를 누를 수 있다
    expect(screen.getByText("기도할 제목이 없어요")).toBeTruthy();
    fireEvent.press(screen.getByTestId("prayer-detail-complete"));
    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith(
        "기도 완료 실패",
        "이번 주 기도 완료는 이미 처리되었어요.",
      ),
    );

    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("opens prayer cards and application actions", async () => {
    jest.mocked(router.push).mockClear();
    jest.spyOn(prayerService, "fetchPrayerOpenCohorts").mockResolvedValue([
      {
        id: "11",
        title: "월요일 오전 기도방",
        weekday: "mon",
        period: "morning",
        memberCount: 24,
        joined: true,
      },
      {
        id: "12",
        title: "목요일 오후 기도방",
        weekday: "thu",
        period: "afternoon",
        memberCount: 5,
        joined: false,
      },
      {
        id: "13",
        title: "금요일 오전 기도방",
        weekday: "fri",
        period: "morning",
        memberCount: 8,
        joined: false,
      },
    ]);
    renderWithClient(<PrayerScreen />);
    await screen.findByText("내 기도방");

    // 내 기도: 참여 중인 방만. 승인 대기는 '기도방 신청' 세그먼트에 있다.
    expect(screen.getAllByText("기도방 보기")).toHaveLength(1);
    expect(screen.queryByText("승인 대기")).toBeNull();
    fireEvent.press(
      screen.getByTestId("prayer-room-prayer-overview-room-mon-am-action"),
    );
    expect(router.push).toHaveBeenCalledWith(
      "/prayer/prayer-overview-room-mon-am",
    );
    fireEvent.press(screen.getByLabelText("내 기도제목 전체보기"));
    expect(router.push).toHaveBeenCalledWith("/prayer/request");

    const requestCard = screen.getByTestId(
      "prayer-request-card-prayer-overview-request-1",
    );
    expect(requestCard.props.accessibilityRole).toBeUndefined();
    expect(requestCard.props.onPress).toBeUndefined();

    fireEvent.press(screen.getByTestId("prayer-segment-apply"));
    expect(await screen.findByText("승인 대기 중인 신청")).toBeTruthy();
    expect(await screen.findByText("금요일 오전 기도방")).toBeTruthy();
    // 이미 참여 중이거나 같은 요일·시간으로 승인 대기면 누르지 않는 카드
    expect(screen.getByText("참여중")).toBeTruthy();
    expect(screen.getByTestId("prayer-open-11").props.onPress).toBeUndefined();
    expect(screen.getByTestId("prayer-open-12").props.onPress).toBeUndefined();
    fireEvent.press(screen.getByTestId("prayer-open-13"));
    expect(router.push).toHaveBeenCalledWith({
      pathname: "/prayer/apply",
      params: { weekday: "fri", period: "morning" },
    });
    fireEvent.press(screen.getByTestId("prayer-apply-pick"));
    expect(router.push).toHaveBeenCalledWith("/prayer/apply");

    const cancelSpy = jest
      .spyOn(prayerService, "cancelPrayerApplication")
      .mockResolvedValueOnce(undefined);
    fireEvent.press(screen.getByLabelText("참여 신청 취소"));
    fireEvent.press(await screen.findByTestId("confirm-dialog-confirm"));
    await waitFor(() => expect(cancelSpy).toHaveBeenCalledWith("app-9"));
  });

  it("renders empty states when prayer rooms and requests are empty", async () => {
    jest.mocked(router.push).mockClear();
    jest.spyOn(prayerService, "fetchPrayerOverview").mockResolvedValue({
      rooms: [],
      requests: [],
    });

    renderWithClient(<PrayerScreen />);

    expect(await screen.findByTestId("prayer-rooms-empty")).toBeTruthy();
    expect(screen.getByText("참여 중인 기도방이 없어요")).toBeTruthy();
    expect(screen.getByTestId("prayer-requests-empty")).toBeTruthy();
    expect(screen.getByText("등록된 기도제목이 없어요")).toBeTruthy();
    fireEvent.press(screen.getByTestId("prayer-requests-empty-action"));
    expect(router.push).toHaveBeenCalledWith("/modal/prayer-new");

    // 빈 상자의 '기도방 신청'은 신청 세그먼트로 옮긴다
    fireEvent.press(screen.getByTestId("prayer-rooms-empty-action"));
    expect(await screen.findByTestId("prayer-open-empty")).toBeTruthy();
    expect(screen.getByText("지금은 신청 기간이 아니에요")).toBeTruthy();
    // 신청할 수 있는 방이 없으면 요일·시간 골라 신청하기 버튼도 없다
    expect(screen.queryByTestId("prayer-apply-pick")).toBeNull();
    expect(screen.queryByText("승인 대기 중인 신청")).toBeNull();
  });

  const openRoom = (
    weekday: "mon" | "wed" | "fri",
    period: "morning" | "afternoon",
    joined = false,
  ) => ({
    id: `${weekday}-${period}`,
    title: `${weekday} ${period}`,
    weekday,
    period,
    memberCount: 3,
    joined,
  });

  it("lets only open prayer rooms be picked", async () => {
    jest.spyOn(memberHooks, "useMemberMe").mockReturnValue({
      data: { name: "홍길동", phone: "010-1234-5678" },
    } as never);
    jest
      .spyOn(prayerService, "fetchPrayerOpenCohorts")
      .mockResolvedValue([
        openRoom("mon", "morning", true),
        openRoom("wed", "morning"),
        openRoom("fri", "afternoon"),
      ]);
    renderWithClient(<PrayerApplyScreenRoute />);

    expect(screen.getByText("기도방 참여 신청")).toBeTruthy();
    expect(await screen.findByText("요일과 시간을 골라주세요")).toBeTruthy();
    expect(screen.getByText("다음")).toBeTruthy();
    const stateOf = (id: string) =>
      screen.getByTestId(`prayer-apply-${id}`).props.accessibilityState;
    // 참여 중인 월요일과 열리지 않은 화요일은 흐리게 두고, 열린 첫 방을 골라 둔다
    expect(stateOf("day-mon")).toMatchObject({ disabled: true });
    expect(stateOf("day-tue")).toMatchObject({ disabled: true });
    expect(stateOf("day-wed")).toMatchObject({ checked: true });
    expect(stateOf("time-morning")).toMatchObject({ checked: true });
    expect(stateOf("time-afternoon")).toMatchObject({ disabled: true });
    // 요일을 바꾸면 그 요일에 열린 시간으로 옮긴다
    fireEvent.press(screen.getByTestId("prayer-apply-day-fri"));
    expect(stateOf("time-afternoon")).toMatchObject({ checked: true });
    expect(stateOf("time-morning")).toMatchObject({ disabled: true });
    // 신청자 정보 카드는 뺀다
    expect(screen.queryByText("신청자 정보")).toBeNull();
  });

  it("tells when no prayer room is open or the phone is missing", async () => {
    const member = jest.spyOn(memberHooks, "useMemberMe").mockReturnValue({
      data: { name: "홍길동", phone: "010-1234-5678" },
    } as never);
    const view = renderWithClient(<PrayerApplyScreenRoute />);
    expect(await screen.findByTestId("prayer-apply-empty")).toBeTruthy();
    view.unmount();

    member.mockReturnValue({ data: { name: "홍길동", phone: "" } } as never);
    jest
      .spyOn(prayerService, "fetchPrayerOpenCohorts")
      .mockResolvedValue([openRoom("wed", "morning")]);
    renderWithClient(<PrayerApplyScreenRoute />);
    expect(await screen.findByTestId("prayer-apply-no-phone")).toBeTruthy();
    expect(screen.queryByTestId("prayer-apply")).toBeNull();
  });

  it("asks for confirmation before applying", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({
      weekday: "fri",
      period: "afternoon",
    });
    jest.spyOn(memberHooks, "useMemberMe").mockReturnValue({
      data: { name: "홍길동", phone: "010-1234-5678" },
    } as never);
    const createSpy = jest
      .spyOn(prayerService, "createPrayerApplication")
      .mockResolvedValueOnce(1);
    jest
      .spyOn(prayerService, "fetchPrayerOpenCohorts")
      .mockResolvedValue([
        openRoom("wed", "morning"),
        openRoom("fri", "afternoon"),
      ]);
    renderWithClient(<PrayerApplyScreenRoute />);

    fireEvent.press(await screen.findByTestId("prayer-apply"));
    expect(await screen.findByText("금요일 오후 기도방")).toBeTruthy();
    expect(
      screen.getByText(
        "관리자 승인을 기다려야 해요. 취소해도 다시 신청할 수 있어요.",
      ),
    ).toBeTruthy();
    expect(createSpy).not.toHaveBeenCalled();
    fireEvent.press(screen.getByText("신청하기"));
    await waitFor(() =>
      expect(createSpy).toHaveBeenCalledWith({
        yoil: 5,
        timeSlot: "PM",
        applicantName: "홍길동",
        applicantPhone: "010-1234-5678",
      }),
    );
    // 성공은 시스템 알림 대신 토스트로 알린다
    expect(
      await screen.findByText("금요일 오후 기도방 참여를 신청했어요"),
    ).toBeTruthy();
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("renders the prayer request screen", async () => {
    jest.mocked(router.push).mockClear();
    renderWithClient(<PrayerRequestScreenRoute />);

    expect(screen.getByText("내 기도제목")).toBeTruthy();
    expect(screen.getByText("기도제목은 승인 후 공개돼요")).toBeTruthy();
    // 아래 고정 버튼은 없고, 빈 화면에서 바로 작성으로 간다
    expect(screen.queryByText("응답완료 요청하기")).toBeNull();
    fireEvent.press(await screen.findByTestId("prayer-request-empty-action"));
    expect(router.push).toHaveBeenCalledWith("/modal/prayer-new");
  });

  it("sends the typed answer content from inside the open topic card", async () => {
    const topic = {
      categoryId: 1,
      categoryName: "건강",
      content: "수술이 잘 끝나기를",
      rejectReason: null,
      writerName: null,
      mine: true,
      emergency: false,
      emergencyEndAt: null,
      answerContent: null,
      answeredAt: null,
      receivedAt: null,
      createdAt: null,
    };
    jest.spyOn(prayerService, "fetchMyPrayerTopics").mockResolvedValue([
      { ...topic, id: 7, title: "어머니 회복", status: "OPEN" },
      { ...topic, id: 8, title: "취업", status: "REVIEW" },
    ]);
    const answerSpy = jest
      .spyOn(prayerService, "requestPrayerTopicAnswer")
      .mockResolvedValueOnce(undefined);
    renderWithClient(<PrayerRequestScreenRoute />);

    expect(await screen.findByText("어머니 회복")).toBeTruthy();
    // 이동하지 않는 카드라 › 화살표가 없고, 공개중 카드에만 '응답받았어요'
    expect(screen.queryByTestId("card-chevron")).toBeNull();
    expect(screen.getAllByText("응답받았어요")).toHaveLength(1);
    expect(screen.getByText("승인되면 응답을 나눌 수 있어요")).toBeTruthy();
    expect(screen.queryByTestId("prayer-request")).toBeNull();

    fireEvent.press(screen.getByTestId("prayer-request-open-7"));
    expect(
      screen.getByTestId("prayer-request").props.accessibilityState?.disabled,
    ).toBe(true);
    fireEvent.changeText(
      screen.getByLabelText("응답 내용"),
      "  수술이 잘 끝났습니다  ",
    );
    fireEvent.press(screen.getByTestId("prayer-request"));

    await waitFor(() =>
      expect(answerSpy).toHaveBeenCalledWith("7", {
        answerContent: "수술이 잘 끝났습니다",
      }),
    );
    expect(await screen.findByText("응답완료를 요청했어요")).toBeTruthy();
  });
});
