import { createGroupService, type GroupDataSource } from "../groupService";
import { createMarketService, type MarketDataSource } from "../marketService";

const notUsed = () => jest.fn().mockRejectedValue(new Error("not used"));

function marketDataSource(
  overrides: Partial<MarketDataSource> = {},
): MarketDataSource {
  return {
    getCategories: notUsed(),
    getOverviewPage: notUsed(),
    getMyOverviewPage: notUsed(),
    getDetail: notUsed(),
    createPost: notUsed(),
    updatePost: notUsed(),
    deletePost: notUsed(),
    updateStatus: notUsed(),
    createComment: notUsed(),
    updateComment: notUsed(),
    deleteComment: notUsed(),
    ...overrides,
  };
}

function groupDataSource(
  overrides: Partial<GroupDataSource> = {},
): GroupDataSource {
  return {
    getOverviewPage: notUsed(),
    getDetail: notUsed(),
    getMembers: notUsed(),
    getCategories: notUsed(),
    searchManagerCandidates: notUsed(),
    createGroup: notUsed(),
    updateGroup: notUsed(),
    deleteGroup: notUsed(),
    kickMember: notUsed(),
    updateMemberStatus: notUsed(),
    transferLeader: notUsed(),
    updateGroupStatus: notUsed(),
    joinGroup: notUsed(),
    leaveGroup: notUsed(),
    cancelApplication: notUsed(),
    createNotice: notUsed(),
    updateNotice: notUsed(),
    deleteNotice: notUsed(),
    ...overrides,
  };
}

describe("market and group service validation", () => {
  it("trims and creates a market comment through the data source", async () => {
    const dataSource = marketDataSource({
      createComment: jest.fn().mockResolvedValue(undefined),
    });
    const service = createMarketService(dataSource);

    await service.createComment({
      marketId: "1",
      content: "  새 답글  ",
      parentId: "12",
    });
    expect(dataSource.createComment).toHaveBeenCalledWith({
      marketId: "1",
      content: "새 답글",
      parentId: "12",
    });
  });

  it("rejects a market comment over 300 characters", () => {
    const dataSource = marketDataSource({ createComment: jest.fn() });
    const service = createMarketService(dataSource);

    expect(() =>
      service.createComment({ marketId: "1", content: "가".repeat(301) }),
    ).toThrow("댓글은 300자 이내로 입력해 주세요.");
    expect(dataSource.createComment).not.toHaveBeenCalled();
  });

  it("rejects an empty market comment before calling the data source", () => {
    const dataSource = marketDataSource();
    const service = createMarketService(dataSource);

    expect(() =>
      service.createComment({ marketId: "1", content: "   " }),
    ).toThrow("댓글 내용을 입력해주세요.");
    expect(dataSource.createComment).not.toHaveBeenCalled();
  });

  it("validates market post fields and delegates to the data source", async () => {
    const createdDetail = {
      id: "10",
      thumbSeed: 1,
      images: ["file://market.jpg"],
      title: "새 나눔 물품",
      content: "필요한 분께 나누고 싶습니다.",
      categoryLabel: "생활·주방",
      conditionLabel: "사용감 있음" as const,
      status: "sharing" as const,
      authorName: "김은혜",
      createdAt: "2026-12-01T10:00:00",
      isMine: true,
      comments: [],
    };
    const dataSource = marketDataSource({
      createPost: jest.fn().mockResolvedValue(createdDetail),
    });
    const service = createMarketService(dataSource);

    await expect(
      service.createPost({
        images: ["file://market.jpg"],
        category: "home",
        title: "  새 나눔 물품  ",
        condition: "사용감 있음",
        description: "  필요한 분께 나누고 싶습니다.  ",
        location: "  교회 로비  ",
      }),
    ).resolves.toEqual(createdDetail);
    expect(dataSource.createPost).toHaveBeenCalledWith({
      images: ["file://market.jpg"],
      category: "home",
      title: "새 나눔 물품",
      condition: "사용감 있음",
      description: "필요한 분께 나누고 싶습니다.",
      location: "교회 로비",
    });
  });

  it("rejects an empty group notice before calling the data source", () => {
    const dataSource = groupDataSource();
    const service = createGroupService(dataSource);

    expect(() =>
      service.createNotice({ groupId: "1", title: " ", content: "내용" }),
    ).toThrow("공지 제목을 입력해주세요.");
    expect(dataSource.createNotice).not.toHaveBeenCalled();
  });

  it("rejects leaving as the group leader before calling the data source", async () => {
    const dataSource = groupDataSource({
      getDetail: jest.fn().mockResolvedValue({
        id: "1",
        name: "리더 모임",
        description: "설명",
        category: "HOBBY_CULTURE",
        currentMembers: 2,
        maxMembers: 10,
        status: "open",
        leaderName: "이민구",
        isLeader: true,
        isJoined: true,
        members: ["이민구"],
        notices: [],
      }),
    });
    const service = createGroupService(dataSource);

    await expect(service.leaveGroup("1")).rejects.toThrow(
      "소모임장은 탈퇴할 수 없어요. 먼저 이관해주세요",
    );
    expect(dataSource.leaveGroup).not.toHaveBeenCalled();
  });

  it("rejects joining a closed group before calling the data source", async () => {
    const dataSource = groupDataSource({
      getDetail: jest.fn().mockResolvedValue({
        id: "6",
        name: "마감 모임",
        description: "설명",
        category: "HOBBY_CULTURE",
        currentMembers: 10,
        maxMembers: 10,
        status: "closed",
        leaderName: "이민구",
        isLeader: false,
        isJoined: false,
        members: ["이민구"],
        notices: [],
      }),
    });
    const service = createGroupService(dataSource);

    await expect(service.joinGroup("6")).rejects.toThrow("모집이 마감됐어요");
    expect(dataSource.joinGroup).not.toHaveBeenCalled();
  });

  it.each([
    ["pending", "승인 대기 중인 모임이에요"],
    ["rejected", "반려된 모임이에요"],
  ] as const)(
    "rejects joining a %s group before calling the data source",
    async (status, message) => {
      const dataSource = groupDataSource({
        getDetail: jest.fn().mockResolvedValue({
          id: "7",
          name: "승인 전 모임",
          description: "설명",
          category: "HOBBY_CULTURE",
          currentMembers: 1,
          maxMembers: 10,
          status,
          leaderName: "이민구",
          isLeader: false,
          isJoined: false,
          members: ["이민구"],
          notices: [],
        }),
      });
      const service = createGroupService(dataSource);

      await expect(service.joinGroup("7")).rejects.toThrow(message);
      expect(dataSource.joinGroup).not.toHaveBeenCalled();
    },
  );

  it("cancels only a pending application (#350)", async () => {
    const base = {
      id: "8",
      name: "승인제 모임",
      description: "설명",
      category: "HOBBY_CULTURE",
      currentMembers: 1,
      maxMembers: 10,
      status: "open",
      leaderName: "이민구",
      isLeader: false,
      isJoined: false,
      members: ["이민구"],
      notices: [],
    };
    const cancelled = { ...base, myApplicationStatus: null };
    const dataSource = groupDataSource({
      getDetail: jest
        .fn()
        .mockResolvedValueOnce({ ...base, myApplicationStatus: "pending" })
        .mockResolvedValueOnce(cancelled),
      cancelApplication: jest.fn().mockResolvedValue(cancelled),
    });
    const service = createGroupService(dataSource);

    await expect(service.cancelApplication("8")).resolves.toBe(cancelled);
    expect(dataSource.cancelApplication).toHaveBeenCalledWith("8");

    await service.cancelApplication("8");
    expect(dataSource.cancelApplication).toHaveBeenCalledTimes(1);
  });
});
