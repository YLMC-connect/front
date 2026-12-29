import { ApiError } from "../../lib/apiClient";
import type { GroupDetail } from "../../types/group";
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
    getFilteredPage: notUsed(),
    getDetail: notUsed(),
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

  const current = { id: "7", isJoined: true } as GroupDetail;
  const rejection = (code: string) =>
    new ApiError({ status: 400, code, message: "거절" });

  it("sends join, leave and cancel without reading the detail first", async () => {
    const dataSource = groupDataSource({
      joinGroup: jest.fn().mockResolvedValue(current),
      leaveGroup: jest.fn().mockResolvedValue(current),
      cancelApplication: jest.fn().mockResolvedValue(current),
    });
    const service = createGroupService(dataSource);

    await expect(service.joinGroup("7")).resolves.toBe(current);
    await expect(service.leaveGroup("7")).resolves.toBe(current);
    await expect(service.cancelApplication("7")).resolves.toBe(current);
    expect(dataSource.getDetail).not.toHaveBeenCalled();
  });

  it.each([
    ["joinGroup", "COM007"],
    ["joinGroup", "COM014"],
    ["leaveGroup", "COM009"],
    ["cancelApplication", "COM016"],
  ] as const)(
    "%s returns the current detail when the server says %s",
    async (method, code) => {
      const dataSource = groupDataSource({
        [method]: jest.fn().mockRejectedValue(rejection(code)),
        getDetail: jest.fn().mockResolvedValue(current),
      });

      await expect(createGroupService(dataSource)[method]("7")).resolves.toBe(
        current,
      );
    },
  );

  it.each([
    ["joinGroup", "COM006"],
    ["leaveGroup", "COM008"],
    ["cancelApplication", "COM017"],
  ] as const)("%s passes the server rejection %s on", async (method, code) => {
    const error = rejection(code);
    const dataSource = groupDataSource({
      [method]: jest.fn().mockRejectedValue(error),
    });

    await expect(createGroupService(dataSource)[method]("7")).rejects.toBe(
      error,
    );
    expect(dataSource.getDetail).not.toHaveBeenCalled();
  });

  it.each([
    [10, 10, "자리가 모두 찼어요."],
    [3, 10, "거절"],
  ])(
    "공통 오류로 참여하지 못했을 때 %i/%i명이면 이유를 맞춰 알린다",
    async (currentMembers, maxMembers, message) => {
      const dataSource = groupDataSource({
        joinGroup: jest
          .fn()
          .mockRejectedValue(
            new ApiError({ status: 400, code: "COMMON002", message: "거절" }),
          ),
        getDetail: jest
          .fn()
          .mockResolvedValue({ ...current, currentMembers, maxMembers }),
      });

      await expect(
        createGroupService(dataSource).joinGroup("7"),
      ).rejects.toThrow(message);
    },
  );
});
