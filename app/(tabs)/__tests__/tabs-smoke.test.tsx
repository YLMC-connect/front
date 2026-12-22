import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react-native";
import {
  router,
  useIsFocused,
  useLocalSearchParams,
  useNavigation,
  usePathname,
  useRouter,
} from "expo-router";
import { Alert, Linking, StyleSheet } from "react-native";
import GroupDetailScreen from "../group/[id]";
import GroupMembersScreen from "../group/members";
import GroupScreen from "../group";
import GroupNoticesScreen from "../group/notices";
import HomeScreen from "../index";
import LifeStudyDetailScreen from "../life-study/[id]";
import LifeStudyApplyScreenRoute from "../life-study/apply";
import LifeStudyScreen from "../life-study";
import MarketScreen from "../market";
import MarketDetailScreen from "../market/[id]";
import MyPageScreen from "../../mypage";
import ActivityScreen from "../../mypage/activity";
import EditProfileScreen from "../../mypage/edit";
import FaqScreen from "../../mypage/faq";
import PasswordChangeScreen from "../../mypage/password";
import MyPageTermsScreen from "../../mypage/terms";
import WithdrawScreen from "../../mypage/withdraw";
import PrayerDetailScreen from "../prayer/[id]";
import PrayerApplyScreenRoute from "../prayer/apply";
import PrayerScreen from "../prayer";
import PrayerRequestScreenRoute from "../prayer/request";
import { theme } from "../../../src/constants/theme";
import { ApiError } from "../../../src/lib/apiClient";
import { renderWithClient } from "../../../src/test/renderWithClient";
import * as authService from "../../../src/services/authService";
import * as groupService from "../../../src/services/groupService";
import * as homeService from "../../../src/services/homeService";
import * as lifeStudyService from "../../../src/services/lifeStudyService";
import * as marketService from "../../../src/services/marketService";
import * as mypageService from "../../../src/services/mypageService";
import * as memberHooks from "../../../src/hooks/useMember";
import * as prayerService from "../../../src/services/prayerService";
import { reportService } from "../../../src/services/reportService";
import * as siteContentService from "../../../src/services/siteContentService";
import type { GroupDetail, GroupOverview } from "../../../src/types/group";
import type {
  MarketDetail,
  MarketDetailComment,
  MarketOverviewItem,
} from "../../../src/types/market";

// 창 닫힘 막기(usePreventRemove)는 네비게이터가 있어야 돌아서 화면 테스트에선 비워 둔다.
jest.mock("expo-router/react-navigation", () => ({
  usePreventRemove: jest.fn(),
}));

/** 기본 소모임 상세에서 멤버 명단만 바꾼다. */
async function mockGroupMemberList(memberList: GroupDetail["memberList"]) {
  const detail = await groupService.fetchGroupDetail("1");
  jest
    .spyOn(groupService, "fetchGroupDetail")
    .mockResolvedValue({ ...detail, memberList });
}

describe("v1 tab smoke screens", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.mocked(useLocalSearchParams).mockReturnValue({});

    jest.spyOn(homeService, "fetchHomeDailyPrayer").mockResolvedValue({
      isToday: true,
      dateLabel: "4월 16일",
      weekday: "thu",
      weekdayLabel: "목요일",
      items: [
        {
          id: "1",
          title: "일터와 가정을 지키는 지혜",
          summary: "우리의 계획보다 주님의 인도하심을 신뢰하게 하소서.",
          content: "",
        },
      ],
    });
    jest.spyOn(homeService, "fetchLatestDawnPrayer").mockResolvedValue({
      id: "dawn-1",
      title: "고린도후서 1:23~2:17",
      summary: "2026. 11. 3. 화요일 ㅡ 고린도후서 1:23~2:17",
      timeLabel: "새벽기도 말씀요약 · 11월 3일",
      body: "본문",
      href: "/dawn?id=1",
    });
    jest.spyOn(homeService, "fetchSundaySermon").mockResolvedValue({
      id: "1",
      timeLabel: "이번 주일 말씀 · 11월 1일",
      title: "넘쳐 흐르는 위로(고후1:1~11)",
      summary: "고린도후서 1장 1 ~ 11절 · 이재홍 전도사",
      thumbnailUrl: "https://img.youtube.com/vi/1t5SPGmJxsg/hqdefault.jpg",
      videoUrl: "https://www.youtube.com/watch?v=1t5SPGmJxsg",
    });

    const marketItems: MarketOverviewItem[] = [
      {
        id: "1",
        thumbSeed: 0,
        title: "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
        authorName: "김은혜",
        createdAt: "2026-12-01T10:00:00",
        status: "sharing",
        category: "BABY_KIDS",
        isMine: true,
      },
      {
        id: "2",
        thumbSeed: 1,
        title: "토스터기·전기주전자 세트 나눔해요",
        authorName: "이요셉",
        createdAt: "2026-12-01T10:00:00",
        status: "sharing",
        category: "APPLIANCE_FURNITURE",
        isMine: false,
      },
      {
        id: "3",
        thumbSeed: 2,
        title: "어린이 동화책 30권 묶음 나눔",
        authorName: "박한나",
        createdAt: "2026-12-01T10:00:00",
        status: "sharing",
        category: "BOOK_STATIONERY",
        isMine: false,
      },
      {
        id: "4",
        thumbSeed: 3,
        title: "유아용 카시트 (사용감 있음)",
        authorName: "최성도",
        createdAt: "2026-12-01T10:00:00",
        status: "reserved",
        category: "BABY_KIDS",
        isMine: false,
      },
    ];
    let marketDetailState: MarketDetail = {
      id: "1",
      thumbSeed: 0,
      title: "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
      content: "아이가 커서 정리합니다.",
      categoryCode: "BABY_KIDS",
      conditionLabel: "상태 좋음",
      status: "sharing",
      authorName: "김은혜",
      // 화면이 그릴 때 "10분 전" 으로 계산한다.
      createdAt: new Date(Date.now() - 10 * 60_000).toISOString(),
      isMine: true,
      comments: [
        {
          id: "comment-1",
          authorName: "이요셉",
          createdAt: "2026-12-01T10:00:00",
          content: "나눔 감사합니다!",
          isMine: false,
          isPostAuthor: false,
          isEdited: false,
          isDeleted: false,
          replies: [],
        },
        {
          id: "comment-2",
          authorName: "박한나",
          createdAt: "2026-12-01T10:00:00",
          content: "혹시 주일 예배 후 수령 가능할까요?",
          isMine: false,
          isPostAuthor: false,
          isEdited: false,
          isDeleted: false,
          replies: [
            {
              id: "comment-4",
              parentId: "comment-2",
              authorName: "김은혜",
              createdAt: "2026-12-01T10:00:00",
              content: "아직 남아있을까요? 늦었지만 가능하면 부탁드려요.",
              isMine: true,
              isPostAuthor: true,
              isEdited: false,
              isDeleted: false,
            },
          ],
        },
        {
          id: "comment-3",
          authorName: "최성도",
          createdAt: "2026-12-01T10:00:00",
          isMine: false,
          isPostAuthor: false,
          isEdited: false,
          isDeleted: true,
          replies: [
            {
              id: "comment-5",
              parentId: "comment-3",
              authorName: "김은혜",
              createdAt: "2026-12-01T10:00:00",
              content: "네 연락드릴게요",
              isMine: true,
              isPostAuthor: true,
              isEdited: false,
              isDeleted: false,
            },
          ],
        },
      ],
    };

    jest.spyOn(marketService, "fetchMarketCategories").mockResolvedValue([
      { code: "CLOTHING_ACC", name: "의류·잡화" },
      { code: "APPLIANCE_FURNITURE", name: "가전·가구" },
      { code: "BOOK_STATIONERY", name: "도서·문구" },
      { code: "BABY_KIDS", name: "유아·아동용품" },
      { code: "OTHER", name: "기타" },
    ]);
    jest.spyOn(marketService, "fetchMarketOverviewPage").mockResolvedValue({
      items: marketItems,
      hasNext: false,
      nextCursor: null,
    });
    jest
      .spyOn(marketService, "fetchMyMarketOverviewPage")
      .mockImplementation(async () => ({
        items: marketItems.filter((item) => item.isMine),
        hasNext: false,
        nextCursor: null,
      }));
    // 댓글을 바꾸면 화면이 상세를 다시 받는다. 최상위 댓글과 답글을 함께 고친다
    const mapMarketComments = (
      update: (comment: MarketDetailComment) => MarketDetailComment,
    ) => {
      marketDetailState = {
        ...marketDetailState,
        comments: marketDetailState.comments.map((root) => ({
          ...update(root),
          replies: root.replies?.map(update),
        })),
      };
    };
    jest
      .spyOn(marketService, "fetchMarketDetail")
      .mockImplementation(async (id) => {
        if (id === "missing") throw new Error("존재하지 않는 나눔입니다.");
        return {
          ...marketDetailState,
          comments: marketDetailState.comments.map((c) => ({
            ...c,
            replies: c.replies?.map((r) => ({ ...r })),
          })),
        };
      });
    jest
      .spyOn(marketService, "createMarketComment")
      .mockImplementation(async (input) => {
        const created: MarketDetailComment = {
          id: `comment-${Date.now()}`,
          ...(input.parentId ? { parentId: input.parentId } : {}),
          authorName: "김은혜",
          createdAt: "2026-12-01T10:00:00",
          content: input.content,
          isMine: true,
          isPostAuthor: marketDetailState.isMine,
          isEdited: false,
          isDeleted: false,
        };
        marketDetailState = {
          ...marketDetailState,
          comments: input.parentId
            ? marketDetailState.comments.map((c) =>
                c.id === input.parentId
                  ? { ...c, replies: [...(c.replies ?? []), created] }
                  : c,
              )
            : [...marketDetailState.comments, { ...created, replies: [] }],
        };
      });
    jest
      .spyOn(marketService, "updateMarketComment")
      .mockImplementation(async (input) => {
        mapMarketComments((c) =>
          c.id === input.commentId
            ? { ...c, content: input.content, isEdited: true }
            : c,
        );
      });
    jest
      .spyOn(marketService, "deleteMarketComment")
      .mockImplementation(async (input) => {
        mapMarketComments((c) =>
          c.id === input.commentId
            ? { ...c, content: undefined, isDeleted: true }
            : c,
        );
      });
    jest.spyOn(marketService, "deleteMarketPost").mockResolvedValue(undefined);

    const groupOverviewData: GroupOverview = {
      groups: [
        {
          id: "1",
          name: "토요 산악회",
          description: "함께 산을 오르며 교제해요",
          category: "HOBBY_CULTURE",
          schedule: "매주 토요일",
          location: "북한산",
          currentMembers: 6,
          maxMembers: 12,
          status: "open",
        },
        {
          id: "2",
          name: "독서 나눔",
          description: "신앙 서적을 함께 읽어요",
          category: "WORSHIP_STUDY",
          schedule: "",
          location: "",
          currentMembers: 8,
          maxMembers: 10,
          status: "open",
        },
        {
          id: "3",
          name: "엄마들의 수다방",
          description: "육아와 신앙을 나눠요",
          category: "CELL",
          schedule: "",
          location: "",
          currentMembers: 10,
          maxMembers: 15,
          status: "open",
        },
        {
          id: "4",
          name: "화요 새벽기도회",
          description: "화요일 새벽을 깨워요",
          category: "PRAYER",
          schedule: "",
          location: "",
          currentMembers: 5,
          maxMembers: 20,
          status: "open",
        },
        {
          id: "5",
          name: "찬양 동아리",
          description: "찬양으로 하나되는 모임",
          category: "HOBBY_CULTURE",
          schedule: "",
          location: "",
          currentMembers: 18,
          maxMembers: 24,
          status: "open",
        },
      ],
      services: [
        {
          id: "service-1",
          linkedGroupId: "5",
          name: "주방 봉사팀",
          schedule: "주일 10:30",
          location: "교회 식당",
          description: "성도들의 식사를 섬겨요",
          currentMembers: 18,
          maxMembers: 24,
          statusLabel: "모집중",
        },
      ],
    };
    let groupDetailState: GroupDetail = {
      id: "1",
      name: "토요 산악회",
      description: "함께 산을 오르며 교제해요",
      category: "HOBBY_CULTURE",
      schedule: "",
      location: "",
      requiresApproval: false,
      memberList: [
        {
          userId: "member-001",
          userName: "김은혜",
          joinedLabel: "2026.01",
          isLeader: true,
          isMine: true,
          status: "approved" as const,
        },
        {
          userId: "member-002",
          userName: "이요셉",
          joinedLabel: "2026.02",
          isLeader: false,
          isMine: false,
          status: "approved" as const,
        },
        {
          userId: "member-003",
          userName: "박한나",
          joinedLabel: "2026.02",
          isLeader: false,
          isMine: false,
          status: "approved" as const,
        },
        {
          userId: "member-004",
          userName: "최성도",
          joinedLabel: "2026.03",
          isLeader: false,
          isMine: false,
          status: "approved" as const,
        },
        {
          userId: "member-005",
          userName: "정다윗",
          joinedLabel: "2026.03",
          isLeader: false,
          isMine: false,
          status: "approved" as const,
        },
        {
          userId: "member-006",
          userName: "한수연",
          joinedLabel: "2026.03",
          isLeader: false,
          isMine: false,
          status: "approved" as const,
        },
        {
          userId: "member-007",
          userName: "강다니엘",
          joinedLabel: "2026.04",
          isLeader: false,
          isMine: false,
          status: "approved" as const,
        },
        {
          userId: "member-008",
          userName: "윤사라",
          joinedLabel: "2026.04",
          isLeader: false,
          isMine: false,
          status: "approved" as const,
        },
      ],
      pendingMembers: [],
      myApplicationStatus: null,
      currentMembers: 6,
      maxMembers: 12,
      status: "open",
      leaderName: "김은혜",
      isLeader: true,
      isJoined: true,
      members: ["김은혜", "이요셉", "박한나", "최성도", "정다윗", "한수연"],
      notices: [
        {
          id: "notice-1",
          title: "5월 18일 토요일 모임 안내",
          content: "오전 8시에 집결합니다.",
          preview: "오전 8시에 집결합니다.",
          // 화면이 그릴 때 "2일 전" 으로 계산한다.
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60_000).toISOString(),
          isEdited: false,
        },
        {
          id: "notice-2",
          title: "신규 멤버 환영합니다",
          content: "함께하게 되어 기쁩니다.",
          preview: "함께하게 되어 기쁩니다.",
          createdAt: "2026-12-01T10:00:00",
          isEdited: false,
        },
      ],
    };

    jest.spyOn(groupService, "fetchGroupOverviewPage").mockResolvedValue({
      ...groupOverviewData,
      myGroups: groupOverviewData.groups.filter((group) =>
        ["1", "2", "3"].includes(group.id),
      ),
      hasNext: false,
      nextCursor: null,
    });
    jest
      .spyOn(groupService, "fetchGroupDetail")
      .mockImplementation(async () => ({
        ...groupDetailState,
        notices: groupDetailState.notices.map((n) => ({ ...n })),
      }));
    jest
      .spyOn(groupService, "createGroupNotice")
      .mockImplementation(async (input) => {
        const notice = {
          id: `notice-${Date.now()}`,
          title: input.title,
          content: input.content,
          preview: input.content,
          createdAt: "2026-12-01T10:00:00",
          isEdited: false,
        };
        groupDetailState = {
          ...groupDetailState,
          notices: [notice, ...groupDetailState.notices],
        };
        return notice;
      });
    jest
      .spyOn(groupService, "updateGroupNotice")
      .mockImplementation(async (input) => {
        const updated = {
          id: input.noticeId,
          title: input.title,
          content: input.content,
          preview: input.content,
          createdAt: "2026-12-01T10:00:00",
          isEdited: true,
        };
        groupDetailState = {
          ...groupDetailState,
          notices: groupDetailState.notices.map((n) =>
            n.id === input.noticeId ? updated : n,
          ),
        };
        return updated;
      });
    jest
      .spyOn(groupService, "deleteGroupNotice")
      .mockImplementation(async (input) => {
        groupDetailState = {
          ...groupDetailState,
          notices: groupDetailState.notices.filter(
            (n) => n.id !== input.noticeId,
          ),
        };
      });

    jest.spyOn(prayerService, "fetchPrayerOverview").mockResolvedValue({
      rooms: [
        {
          id: "prayer-overview-room-mon-am",
          weekday: "mon",
          period: "morning",
          memberCount: 24,
          completedCount: 16,
          participationRate: 67,
          status: "joined",
          myCompleted: false,
        },
        {
          id: "prayer-overview-room-thu-pm",
          weekday: "thu",
          period: "afternoon",
          memberCount: 0,
          status: "pending",
          applicationId: "app-9",
        },
      ],
      requests: [
        {
          id: "prayer-overview-request-1",
          title: "어머님 수술과 회복을 위해",
          category: "건강·치유",
          status: "reviewing",
          description: "관리자 검토 후 공개됩니다",
        },
      ],
    });
    jest
      .spyOn(prayerService, "fetchPrayerCohortStatus")
      .mockResolvedValue(null);
    jest.spyOn(prayerService, "fetchPrayerTopicBoard").mockResolvedValue(null);
    jest.spyOn(prayerService, "fetchMyPrayerTopics").mockResolvedValue([]);
    jest.spyOn(prayerService, "fetchPrayerOpenCohorts").mockResolvedValue([]);

    jest.spyOn(lifeStudyService, "fetchLifeStudyOverview").mockResolvedValue({
      path: {
        completedRequired: 1,
        totalRequired: 5,
        nextRecommendation: "생명언어의 삶",
        eligibility: "생명의 삶 이후 가능",
      },
      openCourses: [
        {
          id: "life-overview-open-1",
          title: "생명의 삶",
          kind: "required",
          weekCount: 13,
          instructorName: "박귀원",
          summary: "신앙의 근본을 바로 세우는 가장 기본 과정",
          applicationPeriod: "2026-06-24 ~ 2026-07-05",
          applicationEndDate: "2026-07-05",
          lifeStudyDate: "2026-07-08",
          yoil: 3,
          capacity: 24,
          enrolledCount: 18,
        },
      ],
      courses: [
        {
          id: "life-overview-course-1",
          title: "생명의 삶",
          kind: "required",
          weekCount: 13,
          instructorName: "박귀원",
          status: "completed",
          summary: "구원의 확신과 신앙의 기본을 세우는 과정",
          target: "등록교인 누구나",
        },
      ],
    });
    jest
      .spyOn(lifeStudyService, "fetchMyLifeStudyCompletions")
      .mockResolvedValue([
        {
          id: "1-1",
          courseId: "1",
          title: "말씀통독의 삶",
          enrolledAt: "2025-03-01",
          completedSessions: 12,
          completedAt: "2026-02-15",
          certificateIssued: true,
        },
      ]);

    jest
      .spyOn(mypageService, "fetchMyPageActivityLifeStudies")
      .mockResolvedValue({
        completionCount: 1,
        applications: [
          {
            cohortId: 9,
            lifeStudyId: 4,
            name: "새가족의 삶",
            cohortNumber: 3,
            startDate: "2026-07-08",
            status: "PENDING",
            description: null,
            appliedAt: "2026-06-25",
          },
        ],
        ongoing: [],
        completed: [
          {
            lifeStudyId: 1,
            name: "말씀통독의 삶",
            cohortId: 2,
            cohortNumber: 1,
            status: "COMPLETED",
            completedAt: "2026-02-15",
            attendCount: 12,
            totalClassCount: 13,
          },
        ],
      });
    jest.spyOn(mypageService, "fetchMyPageActivityPosts").mockResolvedValue({
      items: [
        {
          id: "post-1",
          thumb: 0,
          thumbnailUri: null,
          title: "유아용 카시트 나눔해요",
          state: "open",
          categoryCode: null,
          date: "2026.10.22",
        },
      ],
      currentPage: 1,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      hasNext: false,
      nextPage: null,
    });
    jest.spyOn(mypageService, "fetchMyPageActivityComments").mockResolvedValue({
      items: [],
      currentPage: 1,
      size: 20,
      totalElements: 0,
      totalPages: 0,
      hasNext: false,
      nextPage: null,
    });
    jest.spyOn(mypageService, "fetchMyPageActivityGroups").mockResolvedValue({
      items: [
        {
          id: "group-1",
          name: "토요 산악회",
          members: 6,
          maxMembers: 10,
          status: "open",
          categoryCode: "HOBBY",
          isVolunteer: false,
          joined: "2026.10.21",
          seed: 0,
        },
      ],
      currentPage: 1,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      hasNext: false,
      nextPage: null,
    });
  });
  it("renders the home screen", async () => {
    renderWithClient(<HomeScreen />);

    // 머리줄은 글자 대신 로고를 보여 주고, 읽어 주기로 앱 이름을 알린다.
    expect(screen.getByLabelText("열린문커넥트")).toBeTruthy();
    expect(screen.queryByText("홈")).toBeNull();
    expect(screen.getByLabelText(/내 정보/)).toBeTruthy();
    expect(screen.getByTestId("home-open-mypage")).toBeTruthy();
    expect(await screen.findByTestId("home-greeting")).toBeTruthy();
    expect(
      within(screen.getByTestId("home-greeting")).getAllByText("성도").length,
    ).toBeGreaterThanOrEqual(1);
    expect(await screen.findByTestId("home-daily-prayer")).toBeTruthy();
    expect(screen.getByTestId("home-dawn-prayer")).toBeTruthy();
    expect(screen.getByText("새벽기도 말씀요약")).toBeTruthy();
    expect(screen.getByText("11월 3일")).toBeTruthy();
    expect(screen.getByTestId("home-sunday-sermon")).toBeTruthy();
    expect(screen.getByTestId("home-sunday-sermon-thumbnail")).toBeTruthy();
    expect(screen.getByText("이번 주일 말씀")).toBeTruthy();
    expect(screen.getByText("11월 1일")).toBeTruthy();
    expect(screen.getByText("넘쳐 흐르는 위로(고후1:1~11)")).toBeTruthy();
    expect(screen.queryByText("내 활동 요약")).toBeNull();
  });

  it("opens mypage from the home profile action", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    renderWithClient(<HomeScreen />);

    await screen.findByTestId("home-daily-prayer");
    fireEvent.press(screen.getByTestId("home-open-mypage"));
    expect(push).toHaveBeenCalledWith("/mypage");
  });

  it("opens mypage when the home name or avatar is pressed", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    renderWithClient(<HomeScreen />);

    await screen.findByTestId("home-daily-prayer");
    fireEvent.press(
      within(screen.getByTestId("home-greeting")).getAllByText("성도")[0],
    );
    expect(push).toHaveBeenCalledWith("/mypage");
  });

  it("opens prayer routes and youtube sermon link from home cards", async () => {
    const push = jest.fn();
    const openURLSpy = jest
      .spyOn(Linking, "openURL")
      .mockResolvedValueOnce(true);
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    renderWithClient(<HomeScreen />);

    await screen.findByTestId("home-daily-prayer");
    fireEvent.press(screen.getByTestId("home-dawn-prayer"));
    expect(push).toHaveBeenCalledWith("/dawn?id=1");
    // 잘못 누름 대비: 먼저 묻고, 취소하면 열지 않는다
    fireEvent.press(screen.getByTestId("home-sunday-sermon"));
    expect(openURLSpy).not.toHaveBeenCalled();
    expect(screen.getByText("유튜브에서 말씀을 볼까요?")).toBeTruthy();
    fireEvent.press(screen.getByTestId("confirm-dialog-cancel"));
    expect(openURLSpy).not.toHaveBeenCalled();
    fireEvent.press(screen.getByTestId("home-sunday-sermon"));
    fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));
    expect(openURLSpy).toHaveBeenCalledWith(
      "https://www.youtube.com/watch?v=1t5SPGmJxsg",
    );
    openURLSpy.mockRestore();
  });

  it("renders the market screen", async () => {
    const push = jest.fn();
    jest
      .mocked(useRouter)
      .mockReturnValue({ push, setParams: jest.fn() } as never);
    renderWithClient(<MarketScreen />);

    expect(screen.getByText("나눔")).toBeTruthy();
    expect(screen.getByTestId("screen-market-sticky-controls")).toBeTruthy();
    // 부제는 빼고 목록을 위로 올린다
    expect(
      screen.queryByText("이웃과 물건을 나누며 따뜻함을 전해요"),
    ).toBeNull();
    expect(screen.getByTestId("market-status-all")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("나눔 등록"));
    expect(push).toHaveBeenCalledWith("/modal/market-new");
    // 세그먼트는 '전체 / 내 나눔' 두 개이고 '전체'가 기본이다
    expect(screen.queryByTestId("market-status-sharing")).toBeNull();
    expect(screen.getByTestId("market-status-mine")).toBeTruthy();
    expect(
      screen.getByTestId("market-status-all").props.accessibilityState,
    ).toEqual({ selected: true });
    expect(screen.queryByTestId("market-status-reserved")).toBeNull();
    expect(screen.queryByTestId("market-status-done")).toBeNull();
    expect(
      await screen.findByText(
        "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
      ),
    ).toBeTruthy();
    expect(screen.getByText("토스터기·전기주전자 세트 나눔해요")).toBeTruthy();
  });

  it("moves done posts to the '끝난 나눔' group at the end of 전체", async () => {
    jest.spyOn(marketService, "fetchMarketOverviewPage").mockResolvedValue({
      items: [
        {
          id: "10",
          thumbSeed: 0,
          title: "끝난 책 묶음",
          authorName: "이민구",
          createdAt: "2026-12-01T10:00:00",
          status: "done",
          category: "BOOK_STATIONERY",
          isMine: false,
        },
        {
          id: "11",
          thumbSeed: 1,
          title: "예약된 유모차",
          authorName: "박기쁜",
          createdAt: "2026-12-01T10:00:00",
          status: "reserved",
          category: "BABY_KIDS",
          isMine: false,
        },
        {
          id: "12",
          thumbSeed: 2,
          title: "나눔중인 의자",
          authorName: "장인욱",
          createdAt: "2026-12-01T10:00:00",
          status: "sharing",
          category: "APPLIANCE_FURNITURE",
          isMine: false,
        },
      ],
      nextCursor: null,
      hasNext: false,
    } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({ status: "all" });
    renderWithClient(<MarketScreen />);

    await screen.findByTestId("market-row-active-11");
    // 진행 중 묶음 → '끝난 나눔' 제목 → 끝난 묶음 순서로 줄을 그린다.
    const rowIds = screen
      .getAllByTestId(/^market-row-|^market-done-heading$/)
      .map((node) => node.props.testID);
    expect(rowIds).toEqual([
      "market-row-active-11",
      "market-row-active-12",
      "market-done-heading",
      "market-row-done-10",
    ]);
    expect(
      within(screen.getByTestId("market-row-done-10")).getByText(
        "끝난 책 묶음",
      ),
    ).toBeTruthy();
    expect(screen.getByTestId("market-done-heading")).toHaveTextContent(
      "끝난 나눔",
    );
    // 상태는 사진 위 배지로 보인다
    expect(screen.getByTestId("market-post-10-done")).toBeTruthy();
    expect(screen.getByTestId("market-post-11-reserved")).toBeTruthy();

    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("filters and searches market posts", async () => {
    const setParams = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ setParams } as never);
    renderWithClient(<MarketScreen />);
    await screen.findByText(
      "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
    );

    // 카드 맨 위 카테고리 줄에도 같은 이름이 있어 필터 칩은 testID 로 고른다.
    fireEvent.press(screen.getByTestId("market-category-BOOK_STATIONERY"));
    await waitFor(() =>
      expect(setParams).toHaveBeenCalledWith({ category: "BOOK_STATIONERY" }),
    );
    expect(screen.getByText("어린이 동화책 30권 묶음 나눔")).toBeTruthy();
    expect(
      screen.queryByText("아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)"),
    ).toBeNull();

    // 내릴 때 숨김
    fireEvent.scroll(screen.getByTestId("screen-market-scroll"), {
      nativeEvent: {
        contentOffset: { y: 13 },
        // 목록(FlatList)은 화면·내용 크기도 함께 받는다.
        layoutMeasurement: { width: 390, height: 800 },
        contentSize: { width: 390, height: 2000 },
      },
    });
    expect(
      screen.getByTestId("screen-market-sticky-controls", {
        includeHiddenElements: true,
      }).props.pointerEvents,
    ).toBe("none");

    // 위로 살짝 올리면 세그먼트·필터 다시 표시
    fireEvent.scroll(screen.getByTestId("screen-market-scroll"), {
      nativeEvent: {
        contentOffset: { y: 9 },
        // 목록(FlatList)은 화면·내용 크기도 함께 받는다.
        layoutMeasurement: { width: 390, height: 800 },
        contentSize: { width: 390, height: 2000 },
      },
    });
    expect(
      screen.getByTestId("screen-market-sticky-controls").props.pointerEvents,
    ).toBe("auto");
  });

  it("restores a market category from the list route", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({
      category: "BOOK_STATIONERY",
    });
    renderWithClient(<MarketScreen />);

    expect(
      await screen.findByText("어린이 동화책 30권 묶음 나눔"),
    ).toBeTruthy();
    expect(
      screen.getByTestId("market-category-BOOK_STATIONERY").props
        .accessibilityState,
    ).toEqual({ selected: true });
    expect(
      screen.queryByText("아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)"),
    ).toBeNull();

    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("falls back to all when the route category is not in the server list", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ category: "GONE" });
    const fetchPage = jest.spyOn(marketService, "fetchMarketOverviewPage");
    renderWithClient(<MarketScreen />);

    await waitFor(() =>
      expect(
        screen.getByTestId("market-category-all").props.accessibilityState,
      ).toEqual({ selected: true }),
    );
    expect(fetchPage).toHaveBeenLastCalledWith({
      lastId: undefined,
      category: undefined,
    });

    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("shows only owned posts in the my market segment", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ status: "mine" });
    renderWithClient(<MarketScreen />);

    expect(
      await screen.findByText(
        "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
      ),
    ).toBeTruthy();
    expect(
      screen.getByTestId("market-status-mine").props.accessibilityState,
    ).toEqual({ selected: true });
    expect(screen.queryByText("유아용 카시트 (사용감 있음)")).toBeNull();

    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("updates filter params while keeping detail navigation on the back stack", async () => {
    const navigation = {
      back: jest.fn(),
      push: jest.fn(),
      setParams: jest.fn(),
    };
    jest.mocked(useRouter).mockReturnValue(navigation as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({});
    const list = renderWithClient(<MarketScreen />);

    await screen.findByText(
      "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
    );
    fireEvent.press(screen.getByTestId("market-status-mine"));
    await waitFor(() =>
      expect(navigation.setParams).toHaveBeenCalledWith({ status: "mine" }),
    );

    fireEvent.press(
      screen.getByText("아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)"),
    );
    expect(navigation.push).toHaveBeenCalledWith("/market/1");

    list.unmount();
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: "1" });
    renderWithClient(<MarketDetailScreen />);
    // 불러오는 화면에도 ‹ 가 있다. 상세가 다 뜬 뒤에 눌러야 바뀌는 순간에 눌러 놓치지 않는다
    await screen.findByTestId("market-meta");
    fireEvent.press(screen.getByLabelText("뒤로"));
    expect(navigation.back).toHaveBeenCalledTimes(1);

    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("renders the market detail screen", async () => {
    renderWithClient(<MarketDetailScreen />);

    expect(
      await screen.findByText(
        "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
      ),
    ).toBeTruthy();
    // 지운 댓글은 빼고 답글까지 센다
    expect(screen.getByText("댓글 4")).toBeTruthy();
    expect(
      screen.getByPlaceholderText("받은 댓글에 '답글 달기'로 대화해요"),
    ).toBeTruthy();
    // 당근형: 글쓴이 한 줄(아래 선) → 제목 → 회색 정보 한 줄. 상태 배지 줄은 없다
    expect(
      StyleSheet.flatten(screen.getByTestId("market-author-row").props.style),
    ).toMatchObject({
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    });
    expect(screen.getByTestId("market-meta")).toHaveTextContent(
      /상태 좋음 · 10분 전$/,
    );
    expect(screen.queryByText("나눔중")).toBeNull();
  });

  it("centers the market detail error state in the available screen", async () => {
    const back = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ back } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: "missing" });
    renderWithClient(<MarketDetailScreen />);

    expect(
      await screen.findByText(
        "나눔 글을 불러오지 못했어요. 다시 시도해주세요.",
      ),
    ).toBeTruthy();
    // 오류 화면도 다른 상세처럼 유리 상단바(뒤로)를 그린다
    expect(screen.getByTestId("market-detail-top-bar")).toBeTruthy();
    expect(screen.getByText("나눔")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("뒤로"));
    expect(back).toHaveBeenCalledTimes(1);
    expect(screen.getByText("불러오지 못했어요")).toBeTruthy();
    expect(screen.getByText("다시 시도")).toBeTruthy();
    expect(
      StyleSheet.flatten(
        screen.getByTestId("market-detail-error-center").props.style,
      ),
    ).toMatchObject({
      flex: 1,
      justifyContent: "center",
    });

    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("follows the design-system photo header on the market detail hero", async () => {
    renderWithClient(<MarketDetailScreen />);
    await screen.findByText(
      "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
    );

    const scrim = screen.getByTestId("market-hero-scrim");
    // 사진 위 헤더: 60% → 40% → 0%, 높이 safe-top + 상단바 + 24
    expect(scrim.props.colors).toEqual([
      "rgba(25,31,40,0.6)",
      "rgba(25,31,40,0.4)",
      "rgba(25,31,40,0)",
    ]);
    expect(scrim.props.locations).toEqual([0, 0.5, 1]);
    // 테스트 환경의 safe-top 은 24 라서 24 + 상단바(44) + 24
    expect(StyleSheet.flatten(scrim.props.style)).toMatchObject({
      height: 24 + theme.size.topbarHeight + theme.spacing[6],
    });
    const backStyle = StyleSheet.flatten(
      screen.getByLabelText("뒤로").props.style,
    );
    // 공통 상단바 뒤로 버튼과 같은 크기(아이콘 24 · label 글자 · 높이 44)
    expect(backStyle).toMatchObject({
      minWidth: 68,
      minHeight: theme.layout.touchTarget,
    });
    expect(
      StyleSheet.flatten(screen.getByText("뒤로").props.style),
    ).toMatchObject({
      fontSize: theme.typography.label.fontSize,
    });
    expect(backStyle.borderWidth).toBeUndefined();
    // 밝은 사진에서도 흰 글자가 보이게 사진 위에서는 반투명 어두운 알약을 깐다
    const pill = screen.getAllByTestId("market-header-chip-pill")[0];
    expect(StyleSheet.flatten(pill.props.style)).toMatchObject({
      backgroundColor: theme.colors.photoBadge,
      borderRadius: theme.radius.full,
      opacity: 1,
    });
    expect(backStyle.borderRadius).toBe(theme.radius.full);
    // 사진 위에서는 상단바 배경이 보이지 않는다
    expect(
      StyleSheet.flatten(
        screen.getByTestId("market-detail-header-bar").props.style,
      ),
    ).toMatchObject({ opacity: 0 });
    // 알약 여백만큼 바깥으로 당겨 아이콘·글자는 다른 화면 뒤로 버튼과 같은 자리
    expect(backStyle.marginLeft).toBe(-backStyle.paddingHorizontal);
    expect(backStyle.shadowOpacity).toBeUndefined();
    expect(backStyle.elevation).toBeUndefined();
    // 사진 위에서는 뒤로 버튼 글자가 흰색이라 어두운 그라데이션 위에서도 보인다
    expect(
      StyleSheet.flatten(screen.getByText("뒤로").props.style),
    ).toMatchObject({ color: theme.colors.onPrimary });
  });

  it("shows which photo is on screen and separates comments from the body", async () => {
    const detail = await marketService.fetchMarketDetail("1");
    jest.mocked(marketService.fetchMarketDetail).mockResolvedValueOnce({
      ...detail,
      images: [
        "https://example.com/a.jpg",
        "https://example.com/b.jpg",
        "https://example.com/c.jpg",
      ],
    });
    renderWithClient(<MarketDetailScreen />);
    await screen.findByText(
      "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
    );

    // 사진 아래 점 대신 "1 / 3" 장수 표시. 넘김이 멈추면 바뀐다
    expect(screen.getByText("1 / 3")).toBeTruthy();
    expect(
      StyleSheet.flatten(
        screen.getByTestId("market-photo-counter").props.style,
      ),
    ).toMatchObject({ backgroundColor: theme.colors.photoBadge });
    fireEvent(screen.getByTestId("market-hero-carousel"), "momentumScrollEnd", {
      nativeEvent: { contentOffset: { x: 750 * 2 } },
    });
    expect(screen.getByText("3 / 3")).toBeTruthy();

    // 본문과 댓글 사이 얇은 선, 댓글은 말풍선 없이 평평한 줄
    const comments = StyleSheet.flatten(
      screen.getByTestId("market-comments").props.style,
    );
    expect(comments).toMatchObject({
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
    });
    const row = StyleSheet.flatten(
      screen.getByTestId("market-comment-comment-1").props.style,
    );
    expect(row.flexDirection).toBe("row");
    expect(row.backgroundColor).toBeUndefined();
    // 글쓴이가 단 답글에만 '작성자' 표시
    expect(screen.getByTestId("market-comment-comment-4-author")).toBeTruthy();
    expect(screen.queryByTestId("market-comment-comment-1-author")).toBeNull();
    // 답글은 원 댓글 아래 들여 쓴다
    expect(
      StyleSheet.flatten(
        screen.getByTestId("market-comment-comment-4").props.style,
      ).paddingLeft,
    ).toBeGreaterThan(0);
    // 글쓴이에게는 댓글이 누구에게 보이는지 알린다
    expect(
      screen.getByText("댓글은 나와 댓글 쓴 분만 볼 수 있어요"),
    ).toBeTruthy();
    // 지운 최상위 댓글도 답글이 남아 있으면 대화가 이어진다
    expect(screen.getByText("네 연락드릴게요")).toBeTruthy();
    expect(screen.queryByTestId("market-comment-comment-3-reply")).toBeNull();
  });

  it("closes comment writing on a finished share", async () => {
    const detail = await marketService.fetchMarketDetail("1");
    jest.mocked(marketService.fetchMarketDetail).mockResolvedValueOnce({
      ...detail,
      isMine: false,
      status: "done",
    });
    renderWithClient(<MarketDetailScreen />);

    expect(await screen.findByTestId("market-comment-closed")).toBeTruthy();
    expect(screen.queryByTestId("market-comment-input")).toBeNull();
    expect(screen.getByTestId("market-comment-comment-1")).toBeTruthy();
    expect(screen.queryByTestId("market-comment-comment-1-reply")).toBeNull();
  });

  it("asks before a reply throws away a typed comment", async () => {
    const detail = await marketService.fetchMarketDetail("1");
    jest
      .mocked(marketService.fetchMarketDetail)
      .mockResolvedValueOnce({ ...detail, isMine: false });
    renderWithClient(<MarketDetailScreen />);

    fireEvent.changeText(
      await screen.findByTestId("market-comment-input"),
      "아직 있나요?",
    );
    fireEvent.press(screen.getByTestId("market-comment-comment-1-reply"));
    expect(screen.getByText("쓰던 글을 지울까요?")).toBeTruthy();
    fireEvent.press(screen.getByText("계속 쓰기"));
    expect(screen.getByDisplayValue("아직 있나요?")).toBeTruthy();

    fireEvent.press(screen.getByTestId("market-comment-comment-1-reply"));
    fireEvent.press(screen.getByText("지우기"));
    expect(screen.getByTestId("market-comment-input").props.value).toBe("");
    expect(screen.getByText("답글 취소")).toBeTruthy();
  });

  it("hides the photo counter when the share has no photos", async () => {
    renderWithClient(<MarketDetailScreen />);
    await screen.findByText(
      "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
    );
    expect(screen.queryByTestId("market-photo-counter")).toBeNull();
  });

  it("fades in the header bar behind the fixed back pill when scrolling past the market photo", async () => {
    renderWithClient(<MarketDetailScreen />);
    await screen.findByText(
      "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
    );

    const header = screen.getByTestId("market-detail-sticky-header");
    // 빈 자리는 아래 본문이 눌리게 둔다
    expect(header.props.pointerEvents).toBe("box-none");

    fireEvent.scroll(screen.getByTestId("market-detail-scroll"), {
      nativeEvent: { contentOffset: { y: 800 } },
    });

    // 사진을 지나면 깔릴 상단바 배경(화면 배경색). 투명도는 스크롤에 맞춰 바뀐다(headerFadeProgress)
    expect(
      StyleSheet.flatten(
        screen.getByTestId("market-detail-header-bar").props.style,
      ),
    ).toMatchObject({ backgroundColor: theme.colors.bg });
    // 본문색 글자 한 벌은 읽기 도구에 숨겨 "뒤로"가 한 번만 읽힌다
    expect(screen.getAllByText("뒤로")).toHaveLength(1);
    // 제목("나눔")은 넣지 않는다
    expect(screen.queryByText("나눔")).toBeNull();
    // 버튼 자리·크기는 그대로
    expect(
      StyleSheet.flatten(screen.getByLabelText("뒤로").props.style),
    ).toMatchObject({
      paddingHorizontal: theme.spacing[3],
      marginLeft: -theme.spacing[3],
    });
  });

  it("creates a comment on someone else's market post", async () => {
    const detail = await marketService.fetchMarketDetail("1");
    jest.mocked(marketService.fetchMarketDetail).mockResolvedValue({
      ...detail,
      isMine: false,
      comments: [],
    });
    renderWithClient(<MarketDetailScreen />);

    await screen.findByText(
      "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
    );
    // 다른 사람에게는 내 댓글이 보이지 않는다고 알린다
    expect(screen.getByText("댓글은 글쓴이와 나만 볼 수 있어요")).toBeTruthy();
    fireEvent.changeText(
      screen.getByPlaceholderText("댓글을 입력해주세요"),
      "새로 등록한 댓글",
    );
    fireEvent.press(screen.getByLabelText("댓글 등록"));

    await waitFor(() =>
      expect(marketService.createMarketComment).toHaveBeenCalledWith({
        marketId: "1",
        content: "새로 등록한 댓글",
      }),
    );
    await waitFor(() =>
      expect(
        screen.getByPlaceholderText("댓글을 입력해주세요").props.value,
      ).toBe(""),
    );
  });

  it("lets the post author reply only through a comment's reply button", async () => {
    renderWithClient(<MarketDetailScreen />);

    await screen.findByText("혹시 주일 예배 후 수령 가능할까요?");
    // 글쓴이는 새 댓글을 쓰지 않고 받은 댓글에 답글로 대화한다
    expect(
      screen.getByPlaceholderText("받은 댓글에 '답글 달기'로 대화해요").props
        .editable,
    ).toBe(false);

    fireEvent.press(screen.getByTestId("market-comment-comment-2-reply"));
    fireEvent.changeText(
      screen.getByPlaceholderText("박한나님에게 답글 달기"),
      "주일 예배 후 로비에서 드릴게요",
    );
    fireEvent.press(screen.getByLabelText("답글 등록"));

    expect(
      await screen.findByText("주일 예배 후 로비에서 드릴게요"),
    ).toBeTruthy();
    expect(marketService.createMarketComment).toHaveBeenCalledWith({
      marketId: "1",
      content: "주일 예배 후 로비에서 드릴게요",
      parentId: "comment-2",
    });
    expect(
      await screen.findByPlaceholderText("받은 댓글에 '답글 달기'로 대화해요"),
    ).toBeTruthy();
  });

  it("edits an owned comment from the market detail screen", async () => {
    renderWithClient(<MarketDetailScreen />);

    await screen.findByText("아직 남아있을까요? 늦었지만 가능하면 부탁드려요.");
    fireEvent.press(screen.getByTestId("market-comment-comment-4-edit"));
    fireEvent.changeText(
      screen.getByPlaceholderText("댓글을 수정해주세요"),
      "수정된 댓글 내용",
    );
    fireEvent.press(screen.getByLabelText("댓글 수정"));

    expect(await screen.findByText("수정된 댓글 내용")).toBeTruthy();
    await waitFor(() =>
      expect(
        screen.getByPlaceholderText("받은 댓글에 '답글 달기'로 대화해요").props
          .value,
      ).toBe(""),
    );
  });

  it("deletes an owned comment after confirmation", async () => {
    renderWithClient(<MarketDetailScreen />);

    await screen.findByTestId("market-comment-comment-4-delete");
    const deletedBefore = screen.getAllByText("삭제된 댓글이에요").length;
    fireEvent.press(screen.getByTestId("market-comment-comment-4-delete"));
    // 시스템 알림이 아니라 앱 확인 창으로 묻는다
    expect(screen.getByText("댓글을 삭제할까요?")).toBeTruthy();
    fireEvent.press(screen.getAllByText("삭제").at(-1)!);

    await waitFor(
      () =>
        expect(screen.getAllByText("삭제된 댓글이에요")).toHaveLength(
          deletedBefore + 1,
        ),
      { timeout: 5000 },
    );
    expect(screen.queryByTestId("market-comment-comment-4-delete")).toBeNull();
  });

  it("reports someone else's market post from the ⋯ menu", async () => {
    const submitReport = jest
      .spyOn(reportService, "submitReport")
      .mockResolvedValue(undefined);
    const detail = await marketService.fetchMarketDetail("1");
    jest
      .mocked(marketService.fetchMarketDetail)
      .mockResolvedValueOnce({ ...detail, isMine: false });
    renderWithClient(<MarketDetailScreen />);

    fireEvent.press(await screen.findByTestId("market-more-button"));
    expect(screen.queryByTestId("market-manage-button")).toBeNull();
    fireEvent.press(await screen.findByTestId("market-other-sheet-report"));
    fireEvent.press(await screen.findByText("광고·도배"));
    fireEvent.press(screen.getByTestId("radio-sheet-confirm"));

    await waitFor(() =>
      expect(submitReport).toHaveBeenCalledWith(
        expect.objectContaining({
          targetType: "SHARE",
          targetId: "1",
          reason: "SPAM",
        }),
      ),
    );
    expect(
      await screen.findByText("신고가 접수됐어요. 확인 후 조치할게요."),
    ).toBeTruthy();
    // 댓글 ⋯ 신고는 남의 댓글에만(지운 댓글·내 댓글 제외)
    expect(screen.getAllByLabelText("댓글 메뉴")).toHaveLength(2);
  });

  it("deletes an owned market post and returns to the market list", async () => {
    const replace = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ replace } as never);
    renderWithClient(<MarketDetailScreen />);

    // 상단바 ⋯ → 관리 시트에서 고른다
    fireEvent.press(await screen.findByTestId("market-manage-button"));
    const sheet = await screen.findByTestId("market-manage-sheet");
    expect(
      within(sheet)
        .getAllByRole("button")
        .map((button) => button.props.accessibilityLabel),
    ).toEqual(["수정", "상태 변경", "삭제"]);
    fireEvent.press(screen.getByTestId("market-manage-sheet-delete"));
    expect(await screen.findByText("나눔 글을 삭제할까요?")).toBeTruthy();
    fireEvent.press(screen.getAllByText("삭제").at(-1)!);

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/market"), {
      timeout: 5000,
    });
  });

  it("says so when deleting a market post fails", async () => {
    const replace = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ replace } as never);
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    jest
      .spyOn(marketService, "deleteMarketPost")
      .mockRejectedValueOnce(new Error("network"));
    renderWithClient(<MarketDetailScreen />);

    fireEvent.press(await screen.findByTestId("market-manage-button"));
    fireEvent.press(await screen.findByTestId("market-manage-sheet-delete"));
    fireEvent.press(await screen.findByTestId("confirm-dialog-confirm"));

    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith(
        "삭제 실패",
        "나눔 글을 삭제하지 못했어요. 다시 시도해주세요.",
      ),
    );
    expect(replace).not.toHaveBeenCalled();
    alert.mockRestore();
  });

  it("renders the group screen", async () => {
    const push = jest.fn();
    jest
      .mocked(useRouter)
      .mockReturnValue({ push, setParams: jest.fn() } as never);
    renderWithClient(<GroupScreen />);

    expect(screen.getByText("동행")).toBeTruthy();
    expect(screen.getByText("소모임과 봉사로 함께 걸어가요")).toBeTruthy();
    expect(screen.getAllByText("소모임").length).toBeGreaterThan(0);
    expect(screen.getAllByText("봉사").length).toBeGreaterThan(0);
    expect(screen.getAllByText("내 모임").length).toBeGreaterThan(0);
    fireEvent.press(screen.getByLabelText("소모임 개설"));
    expect(push).toHaveBeenCalledWith("/modal/group-new");
  });

  it("opens the volunteer form from the service tab", async () => {
    const push = jest.fn();
    jest
      .mocked(useRouter)
      .mockReturnValue({ push, setParams: jest.fn() } as never);
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ section: "service" } as never);
    renderWithClient(<GroupScreen />);

    fireEvent.press(await screen.findByLabelText("봉사 개설"));
    expect(push).toHaveBeenCalledWith("/modal/volunteer-new");
  });

  it("shows schedule, location and remaining seats on each group card", async () => {
    renderWithClient(<GroupScreen />);
    await screen.findByTestId("group-card-1");

    // 일정·장소가 있으면 한 줄로, 없으면 줄을 그리지 않는다
    expect(screen.getByTestId("group-card-1-where")).toHaveTextContent(
      "매주 토요일 · 북한산",
    );
    expect(screen.queryByTestId("group-card-2-where")).toBeNull();
    const firstCard = screen.getByTestId("group-card-1");
    // 막대 글자는 화면에 보이고, 낭독은 카드 이름 하나로 한 번만 읽는다
    expect(
      within(firstCard).getByText("6 / 12명", { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(
      within(firstCard).getByText("6자리 남음", {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();
    expect(firstCard.props.accessibilityLabel).toBe(
      "토요 산악회, 모집중, 매주 토요일 · 북한산, 6 / 12명, 6자리 남음",
    );
    expect(
      within(screen.getByTestId("group-card-2")).getByText("2자리 남음", {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();

    fireEvent.press(screen.getByTestId("group-section-service"));
    expect(
      await screen.findByTestId("group-service-card-service-1-where"),
    ).toHaveTextContent("주일 10:30 · 교회 식당");
    expect(
      screen.getByText("신청 17 / 23명", { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  it("renders the joined groups when mine segment is selected", async () => {
    renderWithClient(<GroupScreen />);
    await screen.findByText("내 모임");

    fireEvent.press(screen.getByTestId("group-section-mine"));

    const list = within(screen.getByTestId("screen-group-scroll"));
    expect(await list.findByText("토요 산악회")).toBeTruthy();
    expect(list.getByText("독서 나눔")).toBeTruthy();
    expect(list.getByText("엄마들의 수다방")).toBeTruthy();
  });

  it("filters groups by category and toggles sticky controls on scroll", async () => {
    const setParams = jest.fn();
    jest
      .mocked(useRouter)
      .mockReturnValue({ push: jest.fn(), setParams } as never);
    renderWithClient(<GroupScreen />);
    await screen.findByTestId("group-card-1");

    fireEvent.press(screen.getByTestId("group-category-PRAYER"));
    await waitFor(() =>
      expect(setParams).toHaveBeenCalledWith({ category: "PRAYER" }),
    );

    // 내릴 때 숨김
    fireEvent.scroll(screen.getByTestId("screen-group-scroll"), {
      nativeEvent: {
        contentOffset: { x: 0, y: 13 },
        contentSize: { width: 390, height: 3000 },
        layoutMeasurement: { width: 390, height: 700 },
      },
    });
    expect(
      screen.getByTestId("screen-group-sticky-controls", {
        includeHiddenElements: true,
      }).props.pointerEvents,
    ).toBe("none");

    // 위로 살짝 올리면 세그먼트·필터 다시 표시
    fireEvent.scroll(screen.getByTestId("screen-group-scroll"), {
      nativeEvent: {
        contentOffset: { x: 0, y: 9 },
        contentSize: { width: 390, height: 3000 },
        layoutMeasurement: { width: 390, height: 700 },
      },
    });
    expect(
      screen.getByTestId("screen-group-sticky-controls").props.pointerEvents,
    ).toBe("auto");
  });

  it("loads the remaining pages when a category is selected", async () => {
    const group = (id: string, category: string) => ({
      id,
      name: `모임 ${id}`,
      description: "",
      category,
      schedule: "",
      location: "",
      currentMembers: 1,
      maxMembers: 10,
      status: "open" as const,
      isJoined: false,
    });
    const page = {
      services: [],
      myGroups: [],
      hasNext: false,
      nextCursor: null,
    };
    const fetchPage = jest
      .spyOn(groupService, "fetchGroupOverviewPage")
      .mockImplementation(async ({ lastId } = {}) => {
        if (lastId == null) {
          return {
            ...page,
            groups: [group("30", "OTHER")],
            hasNext: true,
            nextCursor: 30,
          };
        }
        if (lastId === 30) {
          return {
            ...page,
            groups: [group("20", "PRAYER")],
            hasNext: true,
            nextCursor: 20,
          };
        }
        return { ...page, groups: [group("10", "PRAYER")] };
      });
    renderWithClient(<GroupScreen />);
    await screen.findByTestId("group-card-30");
    expect(fetchPage).toHaveBeenCalledTimes(1);

    fireEvent.press(screen.getByTestId("group-category-PRAYER"));

    // 첫 페이지에 없던 모임도, 이미 하나 찾은 뒤의 페이지에 있는 모임도 보인다
    expect(await screen.findByTestId("group-card-20")).toBeTruthy();
    expect(await screen.findByTestId("group-card-10")).toBeTruthy();
    expect(screen.queryByTestId("group-card-30")).toBeNull();
    expect(fetchPage).toHaveBeenCalledTimes(3);
  });

  it("stops loading pages when the server repeats the same cursor", async () => {
    const fetchPage = jest
      .spyOn(groupService, "fetchGroupOverviewPage")
      .mockImplementation(async () => {
        // 막지 못하면 끝없이 돌지 않고 실패로 끝나게 한다
        if (fetchPage.mock.calls.length > 5) throw new Error("too many pages");
        return {
          services: [],
          myGroups: [],
          groups: [],
          hasNext: true,
          nextCursor: 30,
        };
      });
    renderWithClient(<GroupScreen />);
    fireEvent.press(await screen.findByTestId("group-category-PRAYER"));

    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  it("does not retry a failed page by itself while looking for a category", async () => {
    let failNext = true;
    const fetchPage = jest
      .spyOn(groupService, "fetchGroupOverviewPage")
      .mockImplementation(async ({ lastId } = {}) => {
        if (lastId != null && failNext) throw new Error("network");
        return {
          services: [],
          myGroups: [],
          groups: [],
          hasNext: lastId == null,
          nextCursor: lastId == null ? 30 : null,
        };
      });
    renderWithClient(<GroupScreen />);
    fireEvent.press(await screen.findByTestId("group-category-PRAYER"));

    // "없어요"가 아니라 오류로 보이고, 저절로 되풀이하지 않는다
    expect(await screen.findByText("다시 시도")).toBeTruthy();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(fetchPage).toHaveBeenCalledTimes(2);

    failNext = false;
    fireEvent.press(screen.getByText("다시 시도"));
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(3));
  });

  it("resets the existing group list without remounting it for detail", async () => {
    const dispatch = jest.fn();
    let blurGroupList: (() => void) | undefined;
    let focusGroupList: (() => void) | undefined;
    let finishGroupTransition:
      | ((event: { data: { closing: boolean } }) => void)
      | undefined;
    const addListener = jest.fn((event: string, listener: never) => {
      if (event === "blur") blurGroupList = listener;
      if (event === "focus") focusGroupList = listener;
      if (event === "transitionEnd") finishGroupTransition = listener;
      return jest.fn();
    });
    jest.mocked(useNavigation).mockReturnValue({
      addListener,
      dispatch,
      isFocused: () => true,
      getState: () => ({ type: "stack" }),
      getParent: () => undefined,
    } as never);
    jest
      .mocked(useRouter)
      .mockReturnValue({ push: jest.fn(), setParams: jest.fn() } as never);
    try {
      renderWithClient(<GroupScreen />);
      await screen.findByTestId("group-card-1");

      const previousScroll = screen.getByTestId("screen-group-scroll");
      const previousSegmentIndicator = screen.getByTestId(
        "group-section-indicator",
      );
      const previousCategoryIndicator = screen.getByTestId(
        "group-category-indicator",
      );

      dispatch.mockImplementation(() => {
        expect(screen.getByTestId("screen-group-scroll")).toBe(previousScroll);
        expect(screen.getByTestId("group-section-indicator")).toBe(
          previousSegmentIndicator,
        );
        expect(screen.getByTestId("group-category-indicator")).toBe(
          previousCategoryIndicator,
        );
      });

      fireEvent.press(screen.getByTestId("group-card-1"));

      expect(dispatch).toHaveBeenCalledWith({
        type: "PUSH",
        payload: { name: "[id]", params: { id: "1" } },
      });
      expect(blurGroupList).toBeDefined();
      expect(focusGroupList).toBeDefined();
      expect(finishGroupTransition).toBeDefined();

      act(() => blurGroupList?.());
      act(() => finishGroupTransition?.({ data: { closing: true } }));
      expect(screen.getByTestId("screen-group-scroll")).toBe(previousScroll);
      expect(screen.getByTestId("group-section-indicator")).toBe(
        previousSegmentIndicator,
      );
      expect(screen.getByTestId("group-category-indicator")).toBe(
        previousCategoryIndicator,
      );

      act(() => focusGroupList?.());
      expect(screen.getByTestId("screen-group-scroll")).toBe(previousScroll);
    } finally {
      jest.mocked(useNavigation).mockReturnValue({
        addListener: () => () => undefined,
        dispatch: jest.fn(),
        isFocused: () => true,
        getState: () => ({ type: "stack" }),
        getParent: () => undefined,
      } as never);
    }
  });

  it("applies the group category filter to the groups list", async () => {
    const setParams = jest.fn();
    jest
      .mocked(useRouter)
      .mockReturnValue({ push: jest.fn(), setParams } as never);
    renderWithClient(<GroupScreen />);
    await screen.findByTestId("group-card-1");

    fireEvent.press(screen.getByTestId("group-category-PRAYER"));

    expect(screen.getByText("화요 새벽기도회")).toBeTruthy();
    expect(screen.queryByText("찬양 동아리")).toBeNull();
    await waitFor(() =>
      expect(setParams).toHaveBeenCalledWith({ category: "PRAYER" }),
    );
  });

  it("falls back to all groups when the category param is not a server category", async () => {
    jest.spyOn(groupService, "fetchGroupCategories").mockResolvedValue([
      { code: "PRAYER", name: "기도모임" },
      { code: "HOBBY_CULTURE", name: "취미·문화" },
    ]);
    jest.mocked(useLocalSearchParams).mockReturnValue({ category: "bible" });
    renderWithClient(<GroupScreen />);

    // 예전 키(bible)는 서버 목록에 없으니 전체로 돌려 모든 모임을 보인다
    expect(await screen.findByText("화요 새벽기도회")).toBeTruthy();
    await waitFor(() => expect(screen.getByText("찬양 동아리")).toBeTruthy());
  });

  it("updates the group segment without replacing the screen", async () => {
    const dispatch = jest.fn();
    const setParams = jest.fn();
    jest.mocked(useNavigation).mockReturnValue({
      addListener: () => () => undefined,
      dispatch,
      isFocused: () => true,
      getState: () => ({ type: "stack" }),
      getParent: () => undefined,
    } as never);
    jest.mocked(useRouter).mockReturnValue({ setParams } as never);
    renderWithClient(<GroupScreen />);
    await screen.findByTestId("group-card-1");
    const groupCardStyle = StyleSheet.flatten(
      screen.getByTestId("group-card-1").props.style,
    );

    fireEvent.press(screen.getByTestId("group-section-service"));

    const serviceCard = await screen.findByTestId(
      "group-service-card-service-1",
    );
    expect(StyleSheet.flatten(serviceCard.props.style)).toEqual(groupCardStyle);
    expect(screen.getByText("주방 봉사팀")).toBeTruthy();
    expect(screen.getByText("주일 10:30 · 교회 식당")).toBeTruthy();
    const serviceCount = screen.getByTestId(
      "group-service-card-service-1-member-count",
      { includeHiddenElements: true },
    );
    expect(
      within(serviceCount).getByText("신청 17 / 23명", {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();
    fireEvent.press(serviceCard);
    expect(dispatch).toHaveBeenCalledWith({
      type: "PUSH",
      payload: { name: "[id]", params: { id: "5" } },
    });
    await waitFor(() =>
      expect(setParams).toHaveBeenCalledWith({ section: "service" }),
    );
  });

  it("renders the group detail screen", async () => {
    renderWithClient(<GroupDetailScreen />);

    expect(await screen.findByText("토요 산악회")).toBeTruthy();
    // 동행에는 사진이 없어 대표 사진 자리 없이 상단 바 + 본문. 모집중은 진행 중(success) 배지.
    expect(screen.queryByTestId("group-detail-hero")).toBeNull();
    expect(screen.getByTestId("group-detail-sheet")).toBeTruthy();
    expect(screen.getByText("소모임")).toBeTruthy();
    expect(screen.getByText("모집중")).toBeTruthy();
    // 가입한 분에게는 최근 공지를 이름 바로 아래 강조 카드로 먼저 보인다.
    const recent = screen.getByTestId("group-recent-notice");
    expect(within(recent).getByText("5월 18일 토요일 모임 안내")).toBeTruthy();
    expect(within(recent).getByText("최근 공지 · 2일 전")).toBeTruthy();
    expect(screen.queryByText("신규 멤버 환영합니다")).toBeNull();
    // 소모임장·인원은 보기 카드 안 정보 줄.
    expect(
      within(screen.getByTestId("group-detail-info")).getByText("인원"),
    ).toBeTruthy();
    // 멤버는 4명까지 아바타, 나머지는 +N 더보기 · 전체보기.
    expect(screen.getByText("멤버 6")).toBeTruthy();
    expect(screen.getByText("+2")).toBeTruthy();
    expect(screen.getByLabelText("멤버 전체보기")).toBeTruthy();
    // 소모임장 버튼 5개 대신 '소모임 관리' 하나.
    expect(screen.queryByLabelText("수정")).toBeNull();
    expect(screen.getByTestId("group-manage-button")).toBeTruthy();
  });

  it("opens the recent notice list from the detail", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    renderWithClient(<GroupDetailScreen />);

    fireEvent.press(await screen.findByTestId("group-recent-notice"));
    expect(push).toHaveBeenCalledWith("/group/notices?id=1");
  });

  it("groups the leader actions into the manage sheet with delete last", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    renderWithClient(<GroupDetailScreen />);

    fireEvent.press(await screen.findByTestId("group-manage-button"));
    const sheet = await screen.findByTestId("group-manage-sheet");
    const labels = within(sheet)
      .getAllByRole("button")
      .map((button) => button.props.accessibilityLabel);
    expect(labels).toEqual([
      "소모임 수정",
      "공지 관리",
      "멤버 관리",
      "모집 마감하기",
      "소모임장 이관",
      "소모임 삭제",
    ]);

    fireEvent.press(screen.getByTestId("group-manage-sheet-notices"));
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/group/notices?id=1"),
    );

    fireEvent.press(screen.getByTestId("group-manage-button"));
    fireEvent.press(await screen.findByTestId("group-manage-sheet-delete"));
    expect(await screen.findByText("소모임을 삭제할까요?")).toBeTruthy();
  });

  it("confirms before closing recruitment and alerts when it fails", async () => {
    const update = jest
      .spyOn(groupService, "updateGroupStatus")
      .mockRejectedValue(new Error(""));
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    renderWithClient(<GroupDetailScreen />);

    fireEvent.press(await screen.findByTestId("group-manage-button"));
    fireEvent.press(await screen.findByText("모집 마감하기"));
    expect(await screen.findByText("모집을 마감할까요?")).toBeTruthy();
    expect(update).not.toHaveBeenCalled();
    fireEvent.press(screen.getByText("마감"));
    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith(
        "상태 변경 실패",
        "모집 상태를 바꾸지 못했어요. 다시 시도해주세요.",
      ),
    );
    alert.mockRestore();
  });

  const volunteerDetail = {
    id: "1",
    kind: "service" as const,
    name: "성탄 주방 봉사",
    description: "성탄 예배 후 식사 준비를 도와요",
    category: "OTHER",
    schedule: "2026.12.24 (목) 오후 2:00",
    location: "본당 주방",
    requiresApproval: false,
    memberList: [],
    pendingMembers: [],
    myApplicationStatus: null,
    currentMembers: 5,
    maxMembers: 10,
    status: "open" as const,
    leaderName: "박서준",
    isLeader: false,
    isJoined: false,
    members: ["박서준", "김다은", "이하늘"],
    notices: [],
  };

  it("shows a volunteer detail with only what a one-time sign-up needs", async () => {
    jest
      .spyOn(groupService, "fetchGroupDetail")
      .mockResolvedValue(volunteerDetail);
    renderWithClient(<GroupDetailScreen />);

    expect(await screen.findByText("성탄 주방 봉사")).toBeTruthy();
    expect(screen.getByText("담당자")).toBeTruthy();
    expect(screen.getByText("날짜·시간")).toBeTruthy();
    // 담당자를 빼고 센다: 서버 5 / 10명 → 신청 4 / 필요 9명
    expect(screen.getByTestId("volunteer-detail-seats")).toHaveTextContent(
      "신청 4 / 필요 9명 · 5자리 남음",
    );
    expect(screen.getByTestId("group-join-button")).toHaveTextContent(
      "봉사 신청하기",
    );
    // 일회성이라 다른 신청자 명단·공지는 보이지 않는다
    expect(screen.queryByTestId("group-members-section")).toBeNull();
    expect(screen.queryByTestId("volunteer-applicants-section")).toBeNull();
    expect(screen.queryByTestId("group-notice-empty")).toBeNull();
  });

  it("lets a volunteer applicant cancel instead of leaving a group", async () => {
    jest.spyOn(groupService, "fetchGroupDetail").mockResolvedValue({
      ...volunteerDetail,
      isJoined: true,
      myApplicationStatus: "approved",
    });
    renderWithClient(<GroupDetailScreen />);

    expect(await screen.findByTestId("volunteer-applied-hint")).toBeTruthy();
    fireEvent.press(screen.getByTestId("group-leave-button"));
    expect(await screen.findByText("봉사 신청을 취소할까요?")).toBeTruthy();
  });

  it("gives the volunteer host the applicant list and volunteer actions", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    jest.spyOn(groupService, "fetchGroupDetail").mockResolvedValue({
      ...volunteerDetail,
      isLeader: true,
      isJoined: true,
    });
    renderWithClient(<GroupDetailScreen />);

    expect(
      await screen.findByTestId("volunteer-applicants-section"),
    ).toHaveTextContent(/신청자 2/);
    expect(screen.getByText("김다은")).toBeTruthy();
    fireEvent.press(screen.getByTestId("group-manage-button"));
    const sheet = await screen.findByTestId("group-manage-sheet");
    expect(
      within(sheet)
        .getAllByRole("button")
        .map((button) => button.props.accessibilityLabel),
    ).toEqual(["봉사 수정", "신청자 관리", "모집 마감하기", "봉사 삭제"]);
    fireEvent.press(screen.getByTestId("group-manage-sheet-edit"));
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/modal/volunteer-new?id=1"),
    );
  });

  it("tells a non-member above the join button that the leader approves", async () => {
    jest.spyOn(groupService, "fetchGroupDetail").mockResolvedValue({
      id: "1",
      name: "토요 산악회",
      description: "함께 산을 오르며 교제해요",
      category: "HOBBY_CULTURE",
      schedule: "",
      location: "",
      requiresApproval: true,
      memberList: [],
      pendingMembers: [],
      myApplicationStatus: null,
      currentMembers: 6,
      maxMembers: 12,
      status: "open",
      leaderName: "김은혜",
      isLeader: false,
      isJoined: false,
      members: ["김은혜"],
      notices: [
        {
          id: "n",
          title: "멤버에게만 보일 공지",
          content: "내용",
          preview: "내용",
          createdAt: "2026-12-01T10:00:00",
          isEdited: false,
        },
      ],
    });
    renderWithClient(<GroupDetailScreen />);

    expect(await screen.findByTestId("group-approval-hint")).toHaveTextContent(
      "소모임장이 승인하면 참여돼요.",
    );
    // 가입 전에는 소개 → 정보 → 멤버만. 공지는 보이지 않는다.
    expect(screen.queryByTestId("group-recent-notice")).toBeNull();
    expect(screen.queryByText("멤버에게만 보일 공지")).toBeNull();
  });

  it("shows schedule and location and sends a join request for approval groups", async () => {
    const approvalGroup: GroupDetail = {
      id: "1",
      name: "토요 산악회",
      description: "함께 산을 오르며 교제해요",
      category: "HOBBY_CULTURE",
      schedule: "매주 토요일 오전 8시",
      location: "교회 1층 로비",
      requiresApproval: true,
      memberList: [],
      pendingMembers: [],
      myApplicationStatus: null,
      currentMembers: 6,
      maxMembers: 12,
      status: "open",
      leaderName: "김은혜",
      isLeader: false,
      isJoined: false,
      members: ["김은혜"],
      notices: [],
    };
    jest
      .spyOn(groupService, "fetchGroupDetail")
      .mockResolvedValue(approvalGroup);
    const join = jest
      .spyOn(groupService, "joinGroup")
      .mockResolvedValue({ ...approvalGroup, myApplicationStatus: "pending" });
    renderWithClient(<GroupDetailScreen />);

    expect(await screen.findByText("매주 토요일 오전 8시")).toBeTruthy();
    expect(screen.getByText("교회 1층 로비")).toBeTruthy();
    fireEvent.press(screen.getByText("가입 신청하기"));

    // 누르자마자 보내지 않고 확인 창을 먼저 띄운다. 취소하면 보내지 않는다.
    expect(screen.getByText("가입 신청할까요?")).toBeTruthy();
    fireEvent.press(screen.getByText("취소"));
    expect(join).not.toHaveBeenCalled();

    fireEvent.press(screen.getByText("가입 신청하기"));
    fireEvent.press(screen.getByText("신청"));

    await waitFor(() => expect(join).toHaveBeenCalledWith("1"));
    expect(await screen.findByText("가입 신청 취소")).toBeTruthy();
    expect(
      screen.getByText("가입 신청을 보냈어요. 소모임장이 승인하면 참여돼요."),
    ).toBeTruthy();
    // 성공은 시스템 알림이 아니라 토스트로 알린다
    expect(screen.getByText("가입 신청했어요")).toBeTruthy();
  });

  it("keeps a pending application after reopening and lets the applicant cancel it (#350)", async () => {
    const pendingGroup: GroupDetail = {
      id: "1",
      name: "토요 산악회",
      description: "함께 산을 오르며 교제해요",
      category: "HOBBY_CULTURE",
      schedule: "",
      location: "",
      requiresApproval: true,
      memberList: [],
      pendingMembers: [],
      myApplicationStatus: "pending",
      currentMembers: 6,
      maxMembers: 12,
      status: "open",
      leaderName: "김은혜",
      isLeader: false,
      isJoined: false,
      members: ["김은혜"],
      notices: [],
    };
    jest
      .spyOn(groupService, "fetchGroupDetail")
      .mockResolvedValue(pendingGroup);
    const cancel = jest
      .spyOn(groupService, "cancelGroupApplication")
      .mockResolvedValue({ ...pendingGroup, myApplicationStatus: null });
    renderWithClient(<GroupDetailScreen />);

    fireEvent.press(await screen.findByText("가입 신청 취소"));
    expect(screen.getByText("가입 신청을 취소할까요?")).toBeTruthy();
    fireEvent.press(screen.getByText("신청 취소"));

    await waitFor(() => expect(cancel).toHaveBeenCalledWith("1"));
    expect(await screen.findByText("가입 신청하기")).toBeTruthy();
  });

  it("shows the app message, not the server text, when cancelling fails", async () => {
    const pendingGroup: GroupDetail = {
      id: "1",
      name: "토요 산악회",
      description: "",
      category: "HOBBY_CULTURE",
      schedule: "",
      location: "",
      requiresApproval: true,
      memberList: [],
      pendingMembers: [],
      myApplicationStatus: "pending",
      currentMembers: 6,
      maxMembers: 12,
      status: "open",
      leaderName: "김은혜",
      isLeader: false,
      isJoined: false,
      members: ["김은혜"],
      notices: [],
    };
    jest
      .spyOn(groupService, "fetchGroupDetail")
      .mockResolvedValue(pendingGroup);
    jest.spyOn(groupService, "cancelGroupApplication").mockRejectedValue(
      new ApiError({
        code: "COM017",
        message: "server raw message",
        status: 400,
      }),
    );
    renderWithClient(<GroupDetailScreen />);

    fireEvent.press(await screen.findByText("가입 신청 취소"));
    fireEvent.press(screen.getByText("신청 취소"));

    expect(
      await screen.findByText(
        "이미 승인된 멤버예요. 소모임 나가기를 이용해 주세요.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText("server raw message")).toBeNull();
  });

  it("offers to apply again after a rejected application", async () => {
    jest.spyOn(groupService, "fetchGroupDetail").mockResolvedValue({
      id: "1",
      name: "토요 산악회",
      description: "",
      category: "HOBBY_CULTURE",
      schedule: "",
      location: "",
      requiresApproval: true,
      memberList: [],
      pendingMembers: [],
      myApplicationStatus: "rejected",
      currentMembers: 6,
      maxMembers: 12,
      status: "open",
      leaderName: "김은혜",
      isLeader: false,
      isJoined: false,
      members: ["김은혜"],
      notices: [],
    });
    renderWithClient(<GroupDetailScreen />);

    expect(await screen.findByText("다시 신청하기")).toBeTruthy();
    expect(
      screen.getByText("지난 가입 신청이 반려됐어요. 다시 신청할 수 있어요."),
    ).toBeTruthy();
  });

  it("lets the leader approve a pending join request from the members screen", async () => {
    await mockGroupMemberList([
      {
        userId: "leader",
        userName: "김은혜",
        joinedLabel: "2026.01",
        isLeader: true,
        isMine: true,
        status: "approved" as const,
      },
      {
        userId: "applicant",
        userName: "박한나",
        joinedLabel: "방금 전",
        isLeader: false,
        isMine: false,
        status: "pending" as const,
      },
    ]);
    const decide = jest
      .spyOn(groupService, "updateGroupMemberStatus")
      .mockResolvedValue(undefined);
    renderWithClient(<GroupMembersScreen />);

    // 소모임장은 '멤버 | 가입 신청' 탭. 대기 신청자는 멤버 수에 넣지 않는다
    expect(await screen.findByText("멤버 1")).toBeTruthy();
    fireEvent.press(screen.getByText("가입 신청 1"));
    expect(await screen.findByTestId("member-request-applicant")).toBeTruthy();
    expect(screen.getByText("방금 전 신청")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("박한나 가입 승인"));

    await waitFor(() =>
      expect(decide).toHaveBeenCalledWith({
        groupId: "1",
        targetUserId: "applicant",
        status: "approved",
      }),
    );
  });

  it("renders the group notice editor screen", () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ id: "1", mode: "write" });
    renderWithClient(<GroupNoticesScreen />);

    expect(screen.getByText("공지 작성")).toBeTruthy();
    // 옆으로 밀려 들어오는 화면이라 왼쪽 위는 ‹ 뒤로
    expect(screen.getByLabelText("뒤로")).toBeTruthy();
    expect(screen.queryByLabelText("닫기")).toBeNull();
    expect(
      screen.getByText(
        "등록하면 소모임 화면 맨 위에 보여요. 멤버만 볼 수 있어요.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByPlaceholderText("공지 제목을 입력해주세요"),
    ).toBeTruthy();
    expect(screen.queryByTestId("group-notice-delete")).toBeNull();
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("opens the notice screen as a list with a write button for the leader", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: "1" });
    renderWithClient(<GroupNoticesScreen />);

    expect(await screen.findByText("신규 멤버 환영합니다")).toBeTruthy();
    expect(screen.getByText("5월 18일 토요일 모임 안내")).toBeTruthy();
    fireEvent.press(screen.getByTestId("group-notice-write"));
    expect(push).toHaveBeenCalledWith("/group/notices?id=1&mode=write");
    fireEvent.press(screen.getByTestId("group-notice-card-notice-2"));
    expect(push).toHaveBeenCalledWith("/group/notices?id=1&noticeId=notice-2");
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("shows notices read-only to members without a write button", async () => {
    jest.spyOn(groupService, "fetchGroupDetail").mockResolvedValue({
      id: "1",
      name: "토요 산악회",
      description: "",
      category: "HOBBY_CULTURE",
      schedule: "",
      location: "",
      requiresApproval: false,
      memberList: [],
      pendingMembers: [],
      myApplicationStatus: "approved",
      currentMembers: 6,
      maxMembers: 12,
      status: "open",
      leaderName: "김은혜",
      isLeader: false,
      isJoined: true,
      members: ["김은혜"],
      notices: [
        {
          id: "n1",
          title: "교재 준비해 주세요",
          content: "이번 주는 3장까지 읽어 와요.",
          preview: "이번 주는 3장까지 읽어 와요.",
          createdAt: new Date(Date.now() - 24 * 60 * 60_000).toISOString(),
          isEdited: true,
        },
      ],
    });
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: "1" });
    renderWithClient(<GroupNoticesScreen />);

    expect(
      await screen.findByText("이번 주는 3장까지 읽어 와요."),
    ).toBeTruthy();
    expect(screen.getByText("1일 전 · 수정됨")).toBeTruthy();
    expect(screen.queryByTestId("group-notice-write")).toBeNull();
    // 멤버는 공지를 신고할 수 있다(앱 심사 1.2)
    fireEvent.press(screen.getByTestId("group-notice-report-n1"));
    expect(await screen.findByTestId("radio-sheet-confirm")).toBeTruthy();
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("creates a group notice and persists it in the detail", async () => {
    const back = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ back } as never);
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ id: "1", mode: "write" });
    const editor = renderWithClient(<GroupNoticesScreen />);

    fireEvent.changeText(
      screen.getByPlaceholderText("공지 제목을 입력해주세요"),
      "새 모임 공지",
    );
    fireEvent.changeText(
      screen.getByPlaceholderText(/공지 내용을 입력해주세요/),
      "이번 주 모임 장소가 변경되었습니다.",
    );
    fireEvent.press(screen.getByTestId("group-notice-submit"));

    // 저장하면 쓰기 전 화면(공지 목록·상세)으로 돌아간다
    await waitFor(() => expect(back).toHaveBeenCalled(), { timeout: 5000 });
    editor.unmount();
    jest.mocked(useLocalSearchParams).mockReturnValue({});
    renderWithClient(<GroupDetailScreen />);
    // 새 공지가 상세 맨 위 최근 공지가 된다
    const recent = await screen.findByTestId("group-recent-notice");
    expect(within(recent).getByText("새 모임 공지")).toBeTruthy();
  });

  it("updates and deletes a group notice from the editor", async () => {
    const back = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ back } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({
      id: "1",
      noticeId: "notice-1",
    });
    const editor = renderWithClient(<GroupNoticesScreen />);

    await waitFor(() =>
      expect(
        screen.getByPlaceholderText("공지 제목을 입력해주세요").props.value,
      ).toBe("5월 18일 토요일 모임 안내"),
    );
    fireEvent.changeText(
      screen.getByPlaceholderText("공지 제목을 입력해주세요"),
      "수정된 산악회 공지",
    );
    fireEvent.press(screen.getByTestId("group-notice-submit"));
    await waitFor(() => expect(back).toHaveBeenCalledTimes(1), {
      timeout: 5000,
    });
    editor.unmount();

    // 삭제는 오른쪽 위 작은 글자가 아니라 저장 버튼 아래 '공지 삭제'
    const deleteEditor = renderWithClient(<GroupNoticesScreen />);
    await screen.findByTestId("group-notice-delete");
    expect(screen.getByLabelText("공지 삭제")).toBeTruthy();
    fireEvent.press(screen.getByTestId("group-notice-delete"));
    fireEvent.press(screen.getAllByText("삭제").at(-1)!);
    await waitFor(() => expect(back).toHaveBeenCalledTimes(2), {
      timeout: 5000,
    });
    deleteEditor.unmount();

    jest.mocked(useLocalSearchParams).mockReturnValue({});
    renderWithClient(<GroupDetailScreen />);
    await screen.findByText("토요 산악회");
    expect(screen.queryByText("수정된 산악회 공지")).toBeNull();
  });

  it("renders the group members screen", async () => {
    renderWithClient(<GroupMembersScreen />);

    expect(screen.getByText("멤버 관리")).toBeTruthy();
    // 소모임장에게는 '멤버 | 가입 신청' 탭
    expect(await screen.findByText("멤버 8")).toBeTruthy();
    expect(screen.getByText("가입 신청 0")).toBeTruthy();
    expect(screen.getByText("소모임장")).toBeTruthy();
    expect(screen.getByText("나")).toBeTruthy();
    // 줄마다 붙던 작은 내보내기 버튼은 없고, 줄을 누르면 시트에서 고른다.
    expect(screen.queryByText("강퇴")).toBeNull();
    expect(screen.queryByText("내보내기")).toBeNull();
    expect(screen.queryByTestId("member-row-member-001")).toBeNull();
    fireEvent.press(screen.getByTestId("member-row-member-002"));
    fireEvent.press(await screen.findByTestId("group-member-sheet-kick"));
    expect(await screen.findByText("이요셉님을 내보낼까요?")).toBeTruthy();
    expect(
      screen.getByText("내보낸 멤버는 다시 신청해야 들어올 수 있어요."),
    ).toBeTruthy();
  });

  it("transfers the leader from the member sheet", async () => {
    const transferLeader = jest
      .spyOn(groupService, "transferGroupLeader")
      .mockResolvedValue(undefined);
    renderWithClient(<GroupMembersScreen />);

    fireEvent.press(await screen.findByTestId("member-row-member-003"));
    fireEvent.press(await screen.findByTestId("group-member-sheet-transfer"));
    expect(
      await screen.findByText("박한나님께 소모임장을 이관할까요?"),
    ).toBeTruthy();
    fireEvent.press(screen.getByText("이관"));
    await waitFor(() =>
      expect(transferLeader).toHaveBeenCalledWith({
        groupId: "1",
        newLeaderUserId: "member-003",
      }),
    );
  });

  it("opens the request tab first from the pending banner", async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ id: "1", tab: "requests" });
    renderWithClient(<GroupMembersScreen />);

    expect(await screen.findByTestId("group-pending-empty")).toHaveTextContent(
      "기다리는 가입 신청이 없어요",
    );
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("hides member removal for non-leaders opened from view all", async () => {
    await mockGroupMemberList([
      {
        userId: "member-001",
        userName: "김은혜",
        joinedLabel: "2026.01",
        isLeader: true,
        isMine: false,
        status: "approved" as const,
      },
      {
        userId: "member-002",
        userName: "이요셉",
        joinedLabel: "2026.02",
        isLeader: false,
        isMine: true,
        status: "approved" as const,
      },
    ]);
    renderWithClient(<GroupMembersScreen />);

    expect(await screen.findByText("전체 2명")).toBeTruthy();
    expect(screen.getByText("멤버")).toBeTruthy();
    // 일반 멤버에게는 탭도, 누를 줄도 없다
    expect(screen.queryByText("가입 신청 0")).toBeNull();
    expect(screen.queryByTestId("member-row-member-002")).toBeNull();
    expect(screen.queryByText("내보내기")).toBeNull();
  });

  it("renders the group leader transfer screen and selects a member", async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ id: "1", mode: "transfer" });
    renderWithClient(<GroupMembersScreen />);

    expect(screen.getByText("소모임장 이관")).toBeTruthy();
    expect(
      await screen.findByText(
        "이관하면 일반 멤버로 바뀌고 소모임장 권한이 바로 사라져요.",
      ),
    ).toBeTruthy();

    const transferButton = screen.getByTestId("group-transfer-submit");
    expect(transferButton).toBeTruthy();

    const transferLeader = jest
      .spyOn(groupService, "transferGroupLeader")
      .mockResolvedValue(undefined);
    const memberCandidate = await screen.findByTestId(
      "member-transfer-member-002",
    );
    fireEvent.press(memberCandidate);
    fireEvent.press(transferButton);

    expect(
      screen.getByText("이관하면 바로 일반 멤버로 바뀌고, 되돌릴 수 없어요."),
    ).toBeTruthy();
    fireEvent.press(screen.getByText("이관"));
    await waitFor(() =>
      expect(transferLeader).toHaveBeenCalledWith({
        groupId: "1",
        newLeaderUserId: "member-002",
      }),
    );

    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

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

  it("renders the my page screen", () => {
    const back = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ back } as never);
    renderWithClient(<MyPageScreen />);

    expect(screen.getByText("마이페이지")).toBeTruthy();
    expect(screen.getByText("내 활동")).toBeTruthy();
    // 내 활동 세 가지는 3칸 타일, 나머지는 한 목록이다.
    expect(screen.getByTestId("mypage-tile-activity")).toBeTruthy();
    expect(screen.getByTestId("mypage-tile-prayer")).toBeTruthy();
    expect(screen.getByTestId("mypage-tile-life-study")).toBeTruthy();
    expect(screen.getByText("자주 묻는 질문")).toBeTruthy();
    expect(screen.getByText("비밀번호 변경")).toBeTruthy();
    expect(screen.getByText("약관 · 정책")).toBeTruthy();
    expect(screen.queryByText("회원탈퇴")).toBeNull();
    expect(screen.queryByText("차단 사용자")).toBeNull();
    // 글씨 크기는 메뉴가 아니라 맨 위 3칸에서 바로 고른다.
    expect(screen.getByTestId("mypage-font-size")).toBeTruthy();
    expect(screen.getByTestId("mypage-font-size-large")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("뒤로"));
    expect(back).toHaveBeenCalledTimes(1);
  });

  it("shows confirmation dialog and clears the session on confirmed logout", async () => {
    const logout = jest
      .spyOn(authService, "logout")
      .mockRejectedValueOnce(new Error("keystore delete failed"));
    const replace = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ replace } as never);
    renderWithClient(<MyPageScreen />);

    fireEvent.press(screen.getByTestId("mypage-logout"));
    expect(screen.getByText("로그아웃할까요?")).toBeTruthy();

    const logoutButtons = screen.getAllByText("로그아웃");
    fireEvent.press(logoutButtons[logoutButtons.length - 1]);

    await waitFor(() => {
      expect(logout).toHaveBeenCalledTimes(1);
      expect(replace).toHaveBeenCalledWith("/login");
    });
  });

  it("closes the logout dialog when cancelled", () => {
    renderWithClient(<MyPageScreen />);

    fireEvent.press(screen.getByTestId("mypage-logout"));
    expect(screen.getByText("로그아웃할까요?")).toBeTruthy();

    fireEvent.press(screen.getByText("취소"));
    expect(screen.queryByText("로그아웃할까요?")).toBeNull();
  });

  it("opens activity screens from the mypage tiles", () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    renderWithClient(<MyPageScreen />);

    fireEvent.press(screen.getByTestId("mypage-tile-activity"));
    fireEvent.press(screen.getByTestId("mypage-tile-prayer"));
    fireEvent.press(screen.getByTestId("mypage-tile-life-study"));
    expect(push.mock.calls).toEqual([
      ["/mypage/activity"],
      ["/mypage/prayer-history"],
      ["/mypage/life-study-history"],
    ]);
  });

  it("renders the profile edit screen", () => {
    renderWithClient(<EditProfileScreen />);

    expect(screen.getByText("프로필 수정")).toBeTruthy();
    // 상단은 다른 마이페이지 화면처럼 '뒤로'다.
    expect(screen.getByLabelText("뒤로")).toBeTruthy();
    // 이름은 입력칸이 아니라 '바꿀 수 없는 정보' 카드의 글자다. 소속 교회는 바꿀 일이 없어 두지 않는다.
    expect(screen.getByText("바꿀 수 없는 정보")).toBeTruthy();
    expect(screen.queryByText("소속 교회")).toBeNull();
    expect(
      screen.getByText("이름을 바꾸려면 교회 사무실에 말씀해주세요."),
    ).toBeTruthy();
    expect(screen.queryByPlaceholderText("현재 비밀번호")).toBeNull();
    expect(screen.getByText("회원 탈퇴")).toBeTruthy();
  });

  it("opens withdraw from the small link on profile edit", () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    renderWithClient(<EditProfileScreen />);

    fireEvent.press(screen.getByTestId("profile-edit-withdraw"));
    expect(push).toHaveBeenCalledWith("/mypage/withdraw");
  });

  it("renders the password change screen with the strength bar", () => {
    renderWithClient(<PasswordChangeScreen />);

    expect(screen.getByText("비밀번호 변경")).toBeTruthy();
    expect(screen.getByPlaceholderText("현재 비밀번호")).toBeTruthy();
    expect(screen.queryByTestId("password-strength")).toBeNull();
    fireEvent.changeText(
      screen.getByPlaceholderText("새 비밀번호"),
      "abc12345",
    );
    expect(screen.getByTestId("password-strength")).toBeTruthy();
  });

  it("renders the activity screen", async () => {
    renderWithClient(<ActivityScreen />);

    expect(screen.getByText("활동 내역")).toBeTruthy();
    expect(screen.getByText("나눔 글")).toBeTruthy();
    expect(await screen.findByText("유아용 카시트 나눔해요")).toBeTruthy();
    // 개수는 탭 이름과 떨어진 작은 숫자 배지다.
    expect(screen.getByTestId("activity-tabs-posts-count")).toHaveTextContent(
      "1",
    );
    expect(
      screen.getByTestId("activity-tabs-comments-count"),
    ).toHaveTextContent("0");
  });

  it("shows activity comments in one grouped card, with the original post title above each", async () => {
    jest.spyOn(mypageService, "fetchMyPageActivityComments").mockResolvedValue({
      items: [
        {
          id: "c-1",
          shareId: "post-1",
          content: "혹시 아직 나눔 가능할까요?",
          src: "유아용 카시트 나눔해요",
          date: "2시간 전",
        },
      ],
      currentPage: 1,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      hasNext: false,
      nextPage: null,
    });
    renderWithClient(<ActivityScreen />);
    fireEvent.press(await screen.findByText("댓글"));

    // 나눔 글 탭과 같은 흰 묶음 카드에 담는다
    expect(
      StyleSheet.flatten(
        (await screen.findByTestId("activity-comment-list")).props.style,
      ),
    ).toMatchObject({
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
    });
    const row = await screen.findByTestId("activity-comment-c-1");
    const source = within(row).getByTestId("activity-comment-c-1-source");
    // 원글 제목은 작은 회색 한 줄로 맨 위에
    expect(source).toHaveTextContent("유아용 카시트 나눔해요");
    expect(StyleSheet.flatten(source.props.style)).toMatchObject({
      fontSize: theme.typography.caption.fontSize,
      color: theme.colors.textMuted,
    });
    expect(source.props.numberOfLines).toBe(1);
    expect(within(row).getByText("혹시 아직 나눔 가능할까요?")).toBeTruthy();
    expect(within(row).getByText("2시간 전")).toBeTruthy();
  });

  it("opens the original post and group from activity rows", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    renderWithClient(<ActivityScreen />);

    fireEvent.press(await screen.findByTestId("activity-post-post-1"));
    expect(push).toHaveBeenCalledWith("/mypage/market/post-1");

    fireEvent.press(screen.getByText("소모임"));
    // 동행 탭과 같은 카드: 상태·카테고리 배지, 가입일, 인원 막대
    const groupCard = await screen.findByTestId("activity-group-group-1");
    expect(within(groupCard).getByText("모집중")).toBeTruthy();
    expect(within(groupCard).getByText("2026.10.21 가입")).toBeTruthy();
    expect(groupCard.props.accessibilityLabel).toContain("6 / 10명");
    fireEvent.press(groupCard);
    expect(push).toHaveBeenCalledWith("/mypage/group/group-1");
  });

  it("shows an error with retry instead of an empty list when activity fails", async () => {
    jest
      .spyOn(mypageService, "fetchMyPageActivityPosts")
      .mockRejectedValueOnce(new Error("INVALID_RESPONSE"));
    renderWithClient(<ActivityScreen />);

    expect(
      await screen.findByText(
        "활동 내역을 불러오지 못했어요. 다시 시도해주세요.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText("작성한 나눔 글이 없어요")).toBeNull();

    fireEvent.press(screen.getByText("다시 시도"));
    expect(await screen.findByText("유아용 카시트 나눔해요")).toBeTruthy();
  });

  it("loads more activity on scroll, but leaves a failed page to the retry button", async () => {
    const post = (id: string) => ({
      id,
      thumb: 0,
      thumbnailUri: null,
      title: `글 ${id}`,
      state: "open" as const,
      categoryCode: null,
      date: "2026.10.22",
    });
    const page = { size: 20, totalElements: 2, totalPages: 2 };
    const fetchPosts = jest
      .spyOn(mypageService, "fetchMyPageActivityPosts")
      .mockResolvedValueOnce({
        ...page,
        items: [post("a")],
        currentPage: 1,
        hasNext: true,
        nextPage: 1,
      })
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({
        ...page,
        items: [post("b")],
        currentPage: 2,
        hasNext: false,
        nextPage: null,
      });
    renderWithClient(<ActivityScreen />);
    await screen.findByText("글 a");
    const scrollToEnd = () =>
      fireEvent.scroll(screen.getByTestId("activity-scroll"), {
        nativeEvent: {
          layoutMeasurement: { height: 800 },
          contentOffset: { y: 100 },
          contentSize: { height: 900 },
        },
      });

    scrollToEnd();
    const retry = await screen.findByText("다시 시도");
    expect(screen.getByText("글 a")).toBeTruthy();
    scrollToEnd();
    expect(fetchPosts).toHaveBeenCalledTimes(2);

    fireEvent.press(retry);
    expect(await screen.findByText("글 b")).toBeTruthy();
  });

  it("keeps loading more activity after a failed refresh", async () => {
    const page = (id: string, nextPage: number | null) => ({
      items: [
        {
          id,
          thumb: 0,
          thumbnailUri: null,
          title: `글 ${id}`,
          state: "open" as const,
          categoryCode: null,
          date: "2026.10.22",
        },
      ],
      size: 20,
      totalElements: 2,
      totalPages: 2,
      currentPage: nextPage ?? 2,
      hasNext: nextPage !== null,
      nextPage,
    });
    const fetchPosts = jest
      .spyOn(mypageService, "fetchMyPageActivityPosts")
      .mockResolvedValueOnce(page("a", 1))
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(page("b", null));
    renderWithClient(<ActivityScreen />);
    await screen.findByText("글 a");
    const list = screen.getByTestId("activity-scroll");

    await act(async () => {
      list.props.refreshControl.props.onRefresh();
    });
    await waitFor(() => expect(fetchPosts).toHaveBeenCalledTimes(2));
    fireEvent.scroll(list, {
      nativeEvent: {
        layoutMeasurement: { height: 800 },
        contentOffset: { y: 100 },
        contentSize: { height: 900 },
      },
    });
    expect(await screen.findByText("글 b")).toBeTruthy();
  });

  it("adds hyphens to the phone number while typing on profile edit", () => {
    renderWithClient(<EditProfileScreen />);

    fireEvent.changeText(
      screen.getByPlaceholderText("010-XXXX-XXXX"),
      "01012345678",
    );
    expect(screen.getByDisplayValue("010-1234-5678")).toBeTruthy();
  });

  it("renders the FAQ screen", async () => {
    jest.spyOn(siteContentService, "getFaqs").mockResolvedValueOnce([
      {
        id: 1,
        name: "계정",
        faqs: [
          {
            id: 1,
            question: "회원가입은 어떻게 하나요?",
            answer:
              "로그인 화면에서 회원가입을 선택한 뒤 약관 동의와 기본 정보를 입력하면 가입할 수 있습니다.",
          },
        ],
      },
    ]);

    renderWithClient(<FaqScreen />);

    expect(screen.getByText("자주 묻는 질문")).toBeTruthy();
    expect(await screen.findByText("회원가입은 어떻게 하나요?")).toBeTruthy();
    expect(screen.getByText("전체")).toBeTruthy();
    expect(screen.getByText("계정")).toBeTruthy();
  });

  it("shows an error instead of an empty FAQ list when the FAQ fetch fails", async () => {
    jest
      .spyOn(siteContentService, "getFaqs")
      .mockRejectedValue(new Error("INVALID_RESPONSE"));
    renderWithClient(<FaqScreen />);

    expect(
      await screen.findByText(
        "자주 묻는 질문을 불러오지 못했어요. 다시 시도해주세요.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText("아직 올라온 질문이 없어요")).toBeNull();
  });

  it("renders the withdraw screen", () => {
    renderWithClient(<WithdrawScreen />);

    expect(screen.getByText("회원 탈퇴")).toBeTruthy();
    expect(screen.getByText("탈퇴하면 이렇게 돼요")).toBeTruthy();
    expect(screen.getByText("탈퇴하기")).toBeTruthy();
    fireEvent.press(screen.getByTestId("mypage-withdraw"));
    expect(screen.queryByText("정말 탈퇴할까요?")).toBeNull();
    fireEvent.press(screen.getByTestId("withdraw-agree"));
    fireEvent.press(screen.getByTestId("mypage-withdraw"));
    expect(screen.getByText("정말 탈퇴할까요?")).toBeTruthy();
  });

  it("renders the legal document screen", async () => {
    jest
      .spyOn(siteContentService, "getActiveSitePolicy")
      .mockResolvedValueOnce({
        id: 1,
        policyType: 1,
        title: "서비스 이용약관",
        content: "제1조 (목적)\n약관 내용입니다.",
        enforcedAt: "2026-01-01",
      });

    renderWithClient(<MyPageTermsScreen />);

    expect(screen.getByText("약관 · 정책")).toBeTruthy();
    expect(screen.getByText("개인정보 처리방침")).toBeTruthy();
    expect(await screen.findByText("서비스 이용약관")).toBeTruthy();
    expect(screen.getByText("2026.01.01 시행")).toBeTruthy();
    // 조 제목은 본문과 떨어진 소제목이다.
    expect(screen.getByTestId("legal-article-heading")).toHaveTextContent(
      "제1조 (목적)",
    );
    expect(screen.getByText("약관 내용입니다.")).toBeTruthy();
  });

  it("shows an error instead of an empty document when the policy fetch fails", async () => {
    jest
      .spyOn(siteContentService, "getActiveSitePolicy")
      .mockRejectedValue(new Error("INVALID_RESPONSE"));
    renderWithClient(<MyPageTermsScreen />);

    expect(
      await screen.findByText("약관을 불러오지 못했어요. 다시 시도해주세요."),
    ).toBeTruthy();
    expect(screen.queryByText("등록된 약관이 없어요")).toBeNull();
  });
});
