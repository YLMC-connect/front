import { act } from "@testing-library/react-native";
import { renderHookWithClient } from "../../test/renderHookWithClient";
import { useFirstPageRefresh } from "../useFirstPageRefresh";

const KEY = ["list"];
const PAGES = { pages: ["a", "b", "c"], pageParams: [undefined, 1, 2] };

function setup(result: { isError: boolean }) {
  const seen: unknown[] = [];
  const view = renderHookWithClient(() =>
    useFirstPageRefresh(KEY, async () => {
      seen.push(view.queryClient.getQueryData(KEY));
      return result;
    }),
  );
  view.queryClient.setQueryData(KEY, PAGES);
  return { ...view, seen };
}

describe("useFirstPageRefresh", () => {
  it("첫 쪽만 남기고 다시 받는다", async () => {
    const { result, seen } = setup({ isError: false });
    await act(async () => {
      await result.current();
    });
    expect(seen).toEqual([{ pages: ["a"], pageParams: [undefined] }]);
  });

  it("실패하면 보던 쪽을 되돌린다", async () => {
    const { result, queryClient } = setup({ isError: true });
    await act(async () => {
      await result.current();
    });
    expect(queryClient.getQueryData(KEY)).toEqual(PAGES);
  });
});
