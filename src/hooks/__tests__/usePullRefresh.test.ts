import { act, renderHook, waitFor } from "@testing-library/react-native";
import { usePullRefresh } from "../usePullRefresh";

describe("usePullRefresh", () => {
  it("shows the spinner only while a pull-triggered refetch runs", async () => {
    let resolve: () => void = () => undefined;
    const refetch = jest.fn(
      () => new Promise<void>((done) => (resolve = done)),
    );
    const { result } = renderHook(() => usePullRefresh(refetch));

    expect(result.current.refreshing).toBe(false);
    act(() => result.current.onRefresh());
    expect(result.current.refreshing).toBe(true);
    await waitFor(() => expect(refetch).toHaveBeenCalledTimes(1));

    await act(async () => resolve());
    await waitFor(() => expect(result.current.refreshing).toBe(false));
  });

  it("turns the spinner off even when the refetch fails", async () => {
    const { result } = renderHook(() =>
      usePullRefresh(() => Promise.reject(new Error("network"))),
    );

    act(() => result.current.onRefresh());
    await waitFor(() => expect(result.current.refreshing).toBe(false));
  });
});
