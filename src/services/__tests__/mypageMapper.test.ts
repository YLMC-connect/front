import { ApiError } from "../../lib/apiClient";
import {
  formatMyPageActivityDate,
  normalizeMyPageActivityQuery,
  normalizeMyPageGroupQuery,
  readMyPageCommentList,
  readMyPageGroupList,
  readMyPageLifeStudyHistory,
  readMyPagePostList,
} from "../mypageMapper";

const pageMeta = {
  totalElements: 11,
  totalPages: 2,
  currentPage: 1,
  size: 10,
  hasNext: true,
};

const post = {
  id: 4,
  title: "유아용 카시트",
  content: "본문",
  status: "RESERVED",
  statusName: "예약완료",
  categoryCode: "BABY",
  itemStatus: "GOOD",
  viewCount: 3,
  thumbnailUrl: "https://example.test/a.jpg",
  createdAt: "2026-05-12T09:00:00",
  extra: "무시",
};

describe("mypageMapper", () => {
  let warn: jest.SpyInstance;

  beforeEach(() => {
    warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    warn.mockRestore();
  });

  it("maps a 1-based post page onto the activity row and the next 0-based page", () => {
    expect(readMyPagePostList({ ...pageMeta, content: [post] })).toEqual({
      items: [
        {
          id: "4",
          thumb: 4,
          thumbnailUri: "https://example.test/a.jpg",
          title: "유아용 카시트",
          state: "reserved",
          categoryCode: "BABY",
          date: "2026.05.12",
        },
      ],
      currentPage: 1,
      size: 10,
      totalElements: 11,
      totalPages: 2,
      hasNext: true,
      nextPage: 1,
    });
    expect(formatMyPageActivityDate("그대로")).toBe("그대로");
  });

  it("rejects a 0-based currentPage", () => {
    expect(() =>
      readMyPagePostList({ ...pageMeta, currentPage: 0, content: [post] }),
    ).toThrow(ApiError);
  });

  it("keeps the request page 0-based and does not rewrite page 2", () => {
    expect(normalizeMyPageActivityQuery(undefined, "id,desc")).toEqual({
      page: 0,
      size: 10,
      sort: "id,desc",
    });
    expect(
      normalizeMyPageActivityQuery(
        { page: 2, size: 5, sort: "id,asc" },
        "id,desc",
      ),
    ).toEqual({ page: 2, size: 5, sort: "id,asc" });
    expect(() => normalizeMyPageActivityQuery({ page: -1 }, "id,desc")).toThrow(
      "활동 목록 page는 0부터입니다.",
    );
  });

  it("maps a comment onto the source title", () => {
    expect(
      readMyPageCommentList({
        ...pageMeta,
        hasNext: false,
        content: [
          {
            id: 8,
            shareId: 4,
            shareTitle: "유아용 카시트 나눔해요",
            content: "내일 들르겠습니다",
            createdAt: "2026-05-13T01:02:03",
          },
        ],
      }),
    ).toMatchObject({
      items: [
        {
          id: "8",
          shareId: "4",
          content: "내일 들르겠습니다",
          src: "유아용 카시트 나눔해요",
          date: "2026.05.13",
        },
      ],
      nextPage: null,
    });
  });

  it("maps a group without closing the status list", () => {
    const group = {
      id: 3,
      title: "토요 산악회",
      type: "GROUP",
      categoryCode: "HOBBY",
      maxParticipants: 20,
      currentParticipants: 18,
      status: "PAUSED",
      leaderId: "leader-1",
      leaderName: "김모임",
      joinedAt: "2024-11-02T10:00:00",
    };

    expect(
      readMyPageGroupList({ ...pageMeta, content: [group] }),
    ).toMatchObject({
      items: [
        {
          id: "3",
          name: "토요 산악회",
          members: 18,
          maxMembers: 20,
          // 앱이 모르는 상태(PAUSED)는 배지를 그리지 않게 null
          status: null,
          categoryCode: "HOBBY",
          isVolunteer: false,
          joined: "2024.11.02",
          seed: 3,
        },
      ],
    });
    expect(
      readMyPageGroupList({
        ...pageMeta,
        content: [{ ...group, type: "OTHER", leaderName: null }],
      }).items,
    ).toHaveLength(1);
    expect(normalizeMyPageGroupQuery({ type: "VOLUNTEER" })).toMatchObject({
      page: 0,
      size: 10,
      sort: "joinedAt,desc",
      type: "VOLUNTEER",
    });
  });

  it("reads life-study names without inventing nested types", () => {
    const history = readMyPageLifeStudyHistory({
      completionCount: 1,
      applications: [
        {
          cohortId: 9,
          lifeStudyId: "과정",
          name: "경건의 삶",
          cohortNumber: null,
          startDate: "2026-03-01",
          status: "APPLIED",
          description: "대기",
          appliedAt: "2026-02-01",
          extra: "버림",
        },
      ],
      ongoing: [
        {
          cohortId: 9,
          lifeStudyId: 3,
          name: "경건의 삶",
          cohortNumber: 2,
          period: "3월",
          progress: "50%",
          week: 4,
          status: "ONGOING",
          nextClass: "다음 주",
          attendCount: 3,
          totalClassCount: 8,
        },
      ],
      completed: [
        {
          lifeStudyId: 3,
          name: "경건의 삶",
          cohortId: 0,
          cohortNumber: null,
          status: "COMPLETED",
          completedAt: "2026-04-16",
          attendCount: null,
          totalClassCount: null,
        },
      ],
    });

    expect(history.completionCount).toBe(1);
    expect(history.applications[0]).toEqual({
      cohortId: 9,
      lifeStudyId: "과정",
      name: "경건의 삶",
      cohortNumber: null,
      startDate: "2026-03-01",
      status: "APPLIED",
      description: "대기",
      appliedAt: "2026-02-01",
    });
    expect(history.ongoing[0]).not.toHaveProperty("extra");
    expect(history.completed).toHaveLength(1);
    expect(() => readMyPageLifeStudyHistory(null)).toThrow(ApiError);
  });

  it("reads null or missing fields that no screen uses", () => {
    const { content: _content, viewCount: _viewCount, ...postWithout } = post;
    expect(
      readMyPagePostList({
        ...pageMeta,
        content: [{ ...postWithout, thumbnailUrl: null, categoryCode: null }],
      }).items,
    ).toHaveLength(1);
    expect(
      readMyPageCommentList({
        ...pageMeta,
        content: [
          {
            id: 8,
            shareTitle: "나눔",
            content: "댓글",
            createdAt: "2026-05-13T01:02:03",
          },
        ],
      }).items,
    ).toHaveLength(1);
    expect(
      readMyPageLifeStudyHistory({
        applications: [{ cohortId: 9 }],
        ongoing: [],
        completed: [],
      }),
    ).toMatchObject({
      completionCount: null,
      applications: [{ cohortId: 9, name: null, appliedAt: null }],
    });
    expect(warn).not.toHaveBeenCalled();
  });

  it("drops only the page items whose screen fields are wrong", () => {
    const list = readMyPagePostList({
      ...pageMeta,
      content: [
        { ...post, title: null },
        post,
        { ...post, id: 5, statusName: "모름" },
        { ...post, id: 6, createdAt: undefined },
      ],
    });

    expect(list.items.map((item) => item.id)).toEqual(["4"]);
    expect(list.totalElements).toBe(11);
    expect(warn).toHaveBeenCalledWith(
      "[응답 형식] mypage.posts.content[0]: title 형식 오류",
    );
    expect(warn).toHaveBeenCalledWith(
      "[응답 형식] mypage.posts.content[2]: statusName 형식 오류",
    );
    expect(warn).toHaveBeenCalledWith(
      "[응답 형식] mypage.posts.content[3]: createdAt 형식 오류",
    );
    expect(
      readMyPageLifeStudyHistory({
        applications: ["행이 아님"],
        ongoing: [],
        completed: [],
      }).applications,
    ).toEqual([]);
  });

  it("still rejects a page that is not a page", () => {
    expect(() => readMyPagePostList([post])).toThrow(ApiError);
    expect(() => readMyPagePostList({ ...pageMeta, content: null })).toThrow(
      ApiError,
    );
    expect(() =>
      readMyPagePostList({ ...pageMeta, hasNext: "yes", content: [] }),
    ).toThrow(ApiError);
    expect(() =>
      readMyPageLifeStudyHistory({ applications: [], ongoing: [] }),
    ).toThrow(ApiError);
  });

  it("상대 경로 썸네일은 나눔 탭처럼 API 주소를 붙여 전체 주소로 바꾼다", () => {
    const previous = process.env.EXPO_PUBLIC_API_URL;
    process.env.EXPO_PUBLIC_API_URL = "https://api.example.test";
    try {
      const page = readMyPagePostList({
        ...pageMeta,
        content: [{ ...post, thumbnailUrl: "/uploads/share/a.jpg" }],
      });
      expect(page.items[0]?.thumbnailUri).toBe(
        "https://api.example.test/uploads/share/a.jpg",
      );
    } finally {
      if (previous === undefined) delete process.env.EXPO_PUBLIC_API_URL;
      else process.env.EXPO_PUBLIC_API_URL = previous;
    }
  });
});
