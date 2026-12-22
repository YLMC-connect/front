import { act, waitFor } from "@testing-library/react-native";
import { queryKeys } from "../../lib/queryKeys";
import * as marketService from "../../services/marketService";
import { renderHookWithClient } from "../../test/renderHookWithClient";
import type {
  MarketDetail,
  MarketDetailComment,
  MarketInput,
  MarketUpdateInput,
  MarketOverviewItem,
} from "../../types/market";
import {
  useCreateMarketComment,
  useCreateMarketPost,
  useDeleteMarketComment,
  useDeleteMarketPost,
  useUpdateMarketComment,
  useUpdateMarketPost,
} from "../useMarket";

jest.mock("../../services/marketService", () => ({
  createMarketPost: jest.fn(),
  updateMarketPost: jest.fn(),
  deleteMarketPost: jest.fn(),
  createMarketComment: jest.fn(),
  updateMarketComment: jest.fn(),
  deleteMarketComment: jest.fn(),
  fetchMarketDetail: jest.fn(),
  fetchMarketOverviewPage: jest.fn(),
  fetchMyMarketOverviewPage: jest.fn(),
}));

const service = jest.mocked(marketService);

function comment(
  id: string,
  overrides: Partial<MarketDetailComment> = {},
): MarketDetailComment {
  return {
    id,
    authorName: "작성자",
    createdAt: "2026-12-01T10:00:00",
    content: `댓글 ${id}`,
    isMine: true,
    isPostAuthor: false,
    isEdited: false,
    isDeleted: false,
    ...overrides,
  };
}

function detail(overrides: Partial<MarketDetail> = {}): MarketDetail {
  return {
    id: "10",
    thumbSeed: 1,
    title: "책 나눔",
    content: "내용",
    categoryCode: "BOOK_STATIONERY",
    conditionLabel: "좋음",
    status: "sharing",
    authorName: "작성자",
    createdAt: "2026-12-01T10:00:00",
    isMine: true,
    comments: [comment("c1"), comment("c2")],
    ...overrides,
  };
}

const input = {
  title: "책 나눔",
  content: "내용",
} as unknown as MarketInput;
const updateInput = {
  ...input,
  existingImages: [],
} as unknown as Omit<MarketUpdateInput, "marketId">;

beforeEach(() => {
  jest.clearAllMocks();
});

describe("useCreateMarketPost", () => {
  it("성공하면 상세 캐시를 채우고 목록·내 글을 무효화한다", async () => {
    const created = detail({ id: "99" });
    service.createMarketPost.mockResolvedValue(created);
    const { result, queryClient, invalidatedKeys } = renderHookWithClient(() =>
      useCreateMarketPost(),
    );

    await act(() => result.current.mutateAsync(input));

    expect(service.createMarketPost).toHaveBeenCalledWith(input);
    expect(queryClient.getQueryData(queryKeys.market.detail("99"))).toEqual(
      created,
    );
    expect(invalidatedKeys()).toEqual([
      queryKeys.market.overview(),
      queryKeys.market.mine(),
      queryKeys.mypage.activity(),
    ]);
  });

  it("실패하면 에러를 전달하고 캐시를 건드리지 않는다", async () => {
    const error = new Error("network");
    service.createMarketPost.mockRejectedValue(error);
    const { result, queryClient, invalidatedKeys } = renderHookWithClient(() =>
      useCreateMarketPost(),
    );

    await act(async () => {
      await expect(result.current.mutateAsync(input)).rejects.toBe(error);
    });

    await waitFor(() => expect(result.current.error).toBe(error));
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
    expect(invalidatedKeys()).toEqual([]);
  });
});

describe("useUpdateMarketPost", () => {
  it("marketId 를 붙여 호출하고 상세 캐시를 응답으로 교체한다", async () => {
    const updated = detail({ title: "수정됨" });
    service.updateMarketPost.mockResolvedValue(updated);
    const { result, queryClient, invalidatedKeys } = renderHookWithClient(() =>
      useUpdateMarketPost("10"),
    );
    queryClient.setQueryData(queryKeys.market.detail("10"), detail());

    await act(() => result.current.mutateAsync(updateInput));

    expect(service.updateMarketPost).toHaveBeenCalledWith({
      ...updateInput,
      marketId: "10",
    });
    expect(queryClient.getQueryData(queryKeys.market.detail("10"))).toEqual(
      updated,
    );
    expect(invalidatedKeys()).toEqual([
      queryKeys.market.overview(),
      queryKeys.market.mine(),
      queryKeys.mypage.activity(),
    ]);
  });

  it("실패하면 기존 상세 캐시를 유지한다", async () => {
    service.updateMarketPost.mockRejectedValue(new Error("403"));
    const { result, queryClient, invalidatedKeys } = renderHookWithClient(() =>
      useUpdateMarketPost("10"),
    );
    const original = detail();
    queryClient.setQueryData(queryKeys.market.detail("10"), original);

    await act(async () => {
      await expect(result.current.mutateAsync(updateInput)).rejects.toThrow(
        "403",
      );
    });

    expect(queryClient.getQueryData(queryKeys.market.detail("10"))).toEqual(
      original,
    );
    expect(invalidatedKeys()).toEqual([]);
  });
});

describe("useDeleteMarketPost", () => {
  it("상세 캐시를 지우고 내 글을 무효화한다", async () => {
    service.deleteMarketPost.mockResolvedValue(undefined);
    const { result, queryClient, invalidatedKeys } = renderHookWithClient(() =>
      useDeleteMarketPost("10"),
    );
    queryClient.setQueryData(queryKeys.market.detail("10"), detail());

    await act(() => result.current.mutateAsync());

    expect(service.deleteMarketPost).toHaveBeenCalledWith({ marketId: "10" });
    expect(
      queryClient.getQueryState(queryKeys.market.detail("10")),
    ).toBeUndefined();
    expect(invalidatedKeys()).toEqual([
      queryKeys.market.mine(),
      queryKeys.mypage.activity(),
    ]);
  });

  it("무한 스크롤 목록 캐시의 모든 페이지에서 삭제한 글을 뺀다", async () => {
    service.deleteMarketPost.mockResolvedValue(undefined);
    const { result, queryClient, invalidatedKeys } = renderHookWithClient(() =>
      useDeleteMarketPost("10"),
    );
    const item = (id: string) => ({ id }) as MarketOverviewItem;
    queryClient.setQueryData(queryKeys.market.overview(), {
      pages: [
        { items: [item("9"), item("10")], hasNext: true, nextCursor: 10 },
        { items: [item("10"), item("11")], hasNext: false },
      ],
      pageParams: [undefined, 10],
    });
    queryClient.setQueryData(queryKeys.market.detail("10"), detail());

    await act(() => result.current.mutateAsync());

    const overview = queryClient.getQueryData<{
      pages: { items: MarketOverviewItem[] }[];
    }>(queryKeys.market.overview());
    expect(
      overview?.pages.map((page) => page.items.map(({ id }) => id)),
    ).toEqual([["9"], ["11"]]);
    expect(
      queryClient.getQueryState(queryKeys.market.detail("10")),
    ).toBeUndefined();
    expect(invalidatedKeys()).toEqual([
      queryKeys.market.mine(),
      queryKeys.mypage.activity(),
    ]);
  });

  it("실패하면 상세 캐시를 남긴다", async () => {
    service.deleteMarketPost.mockRejectedValue(new Error("500"));
    const { result, queryClient, invalidatedKeys } = renderHookWithClient(() =>
      useDeleteMarketPost("10"),
    );
    queryClient.setQueryData(queryKeys.market.detail("10"), detail());

    await act(async () => {
      await expect(result.current.mutateAsync()).rejects.toThrow("500");
    });

    expect(queryClient.getQueryData(queryKeys.market.detail("10"))).toEqual(
      detail(),
    );
    expect(invalidatedKeys()).toEqual([]);
  });
});

describe("댓글 바꾼 뒤 상세 다시 받기", () => {
  it("답글을 등록하면 parentId 를 넘기고 상세를 다시 받는다", async () => {
    service.createMarketComment.mockResolvedValue(undefined);
    const { result, queryClient } = renderHookWithClient(() =>
      useCreateMarketComment("10"),
    );
    queryClient.setQueryData(queryKeys.market.detail("10"), detail());
    const invalidate = jest.spyOn(queryClient, "invalidateQueries");

    await act(() =>
      result.current.mutateAsync({ content: "답글", parentId: "c1" }),
    );

    expect(service.createMarketComment).toHaveBeenCalledWith({
      marketId: "10",
      content: "답글",
      parentId: "c1",
    });
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: queryKeys.market.detail("10"),
    });
  });

  it("새 댓글에는 parentId 를 보내지 않는다", async () => {
    service.createMarketComment.mockResolvedValue(undefined);
    const { result } = renderHookWithClient(() => useCreateMarketComment("10"));

    await act(() => result.current.mutateAsync({ content: "새 댓글" }));

    expect(service.createMarketComment).toHaveBeenCalledWith({
      marketId: "10",
      content: "새 댓글",
    });
  });

  it("실패하면 상세를 다시 받지 않는다", async () => {
    service.createMarketComment.mockRejectedValue(new Error("400"));
    const { result, queryClient } = renderHookWithClient(() =>
      useCreateMarketComment("10"),
    );
    const invalidate = jest.spyOn(queryClient, "invalidateQueries");

    await act(async () => {
      await expect(
        result.current.mutateAsync({ content: "x" }),
      ).rejects.toThrow("400");
    });

    expect(invalidate).not.toHaveBeenCalled();
  });

  it("수정·삭제 뒤에도 상세를 다시 받는다", async () => {
    service.updateMarketComment.mockResolvedValue(undefined);
    service.deleteMarketComment.mockResolvedValue(undefined);
    const update = renderHookWithClient(() => useUpdateMarketComment("10"));
    const remove = renderHookWithClient(() => useDeleteMarketComment("10"));
    const updateInvalidate = jest.spyOn(
      update.queryClient,
      "invalidateQueries",
    );
    const removeInvalidate = jest.spyOn(
      remove.queryClient,
      "invalidateQueries",
    );

    await act(() =>
      update.result.current.mutateAsync({ commentId: "c2", content: "수정" }),
    );
    await act(() => remove.result.current.mutateAsync("c1"));

    expect(service.updateMarketComment).toHaveBeenCalledWith({
      marketId: "10",
      commentId: "c2",
      content: "수정",
    });
    expect(service.deleteMarketComment).toHaveBeenCalledWith({
      marketId: "10",
      commentId: "c1",
    });
    expect(updateInvalidate).toHaveBeenCalledWith({
      queryKey: queryKeys.market.detail("10"),
    });
    expect(removeInvalidate).toHaveBeenCalledWith({
      queryKey: queryKeys.market.detail("10"),
    });
  });
});
