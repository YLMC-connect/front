import { act, waitFor } from "@testing-library/react-native";
import * as mypageService from "../../services/mypageService";
import { renderHookWithClient } from "../../test/renderHookWithClient";
import type { MyPageActivityPost } from "../../types/mypage";
import { useMyActivityPosts } from "../useMyPageActivity";

jest.mock("../../services/mypageService", () => ({
  fetchMyPageActivityPosts: jest.fn(),
  fetchMyPageActivityComments: jest.fn(),
  fetchMyPageActivityGroups: jest.fn(),
}));

const fetchPosts = jest.mocked(mypageService.fetchMyPageActivityPosts);
const post = (id: string) => ({ id, title: id }) as MyPageActivityPost;
const page = (ids: string[], currentPage: number, hasNext: boolean) => ({
  items: ids.map(post),
  currentPage,
  size: 20,
  totalElements: 3,
  totalPages: 2,
  hasNext,
  nextPage: hasNext ? currentPage : null,
});

describe("useMyActivityPosts", () => {
  it("이어 받은 쪽을 붙이고, 두 쪽에 걸친 같은 글은 한 번만 보인다", async () => {
    fetchPosts
      .mockResolvedValueOnce(page(["a", "b"], 1, true))
      .mockResolvedValueOnce(page(["b", "c"], 2, false));
    const { result } = renderHookWithClient(() => useMyActivityPosts());
    await waitFor(() => expect(result.current.data?.items).toHaveLength(2));
    expect(result.current.data?.total).toBe(3);

    await act(async () => {
      await result.current.fetchNextPage();
    });

    await waitFor(() =>
      expect(result.current.data?.items.map(({ id }) => id)).toEqual([
        "a",
        "b",
        "c",
      ]),
    );
    expect(fetchPosts.mock.calls.map(([query]) => query?.page)).toEqual([0, 1]);
    expect(result.current.hasNextPage).toBe(false);
  });
});
