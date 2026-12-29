import { useLocalSearchParams } from "expo-router";
import * as groupService from "../services/groupService";
import * as homeService from "../services/homeService";
import * as lifeStudyService from "../services/lifeStudyService";
import * as marketService from "../services/marketService";
import * as mypageService from "../services/mypageService";
import * as prayerService from "../services/prayerService";
import type { GroupDetail, GroupOverview } from "../types/group";
import type {
  MarketDetail,
  MarketDetailComment,
  MarketOverviewItem,
} from "../types/market";

// 창 닫힘 막기(usePreventRemove)는 네비게이터가 있어야 돌아서 화면 테스트에선 비워 둔다.

/** 탭 화면 검사가 함께 쓰는 서비스 응답. 검사마다 처음 상태로 다시 만든다. */
export function mockTabServices() {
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
    myServices: [],
    hasNext: false,
    nextCursor: null,
  });
  jest
    .spyOn(groupService, "fetchGroupFilteredPage")
    .mockImplementation(async ({ kind, category, keyword = "" }) => ({
      groups:
        kind === "group"
          ? groupOverviewData.groups.filter(
              (group) =>
                (!category || group.category === category) &&
                group.name.includes(keyword),
            )
          : [],
      services:
        kind === "service"
          ? groupOverviewData.services.filter((item) =>
              item.name.includes(keyword),
            )
          : [],
      hasNext: false,
      nextCursor: null,
    }));
  jest.spyOn(groupService, "fetchGroupDetail").mockImplementation(async () => ({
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
  jest.spyOn(prayerService, "fetchPrayerCohortStatus").mockResolvedValue(null);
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
}
