import { act, renderHook } from "@testing-library/react-native";
import { useRouter } from "expo-router";
import { useStepForm } from "../useStepForm";

const mockPreventRemove = jest.fn();
jest.mock("expo-router/react-navigation", () => ({
  usePreventRemove: (...args: unknown[]) => mockPreventRemove(...args),
}));

describe("useStepForm while saving", () => {
  it("blocks every way of closing, then lets go when saving ends", () => {
    const back = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ back } as never);
    const { result, rerender } = renderHook(
      ({ busy }: { busy: boolean }) =>
        useStepForm({ total: 1, isDirty: false, busy }),
      { initialProps: { busy: true } },
    );

    act(() => result.current.requestClose());
    expect(back).not.toHaveBeenCalled();
    expect(result.current.waitingToFinish).toBe(true);
    expect(result.current.closeConfirm.visible).toBe(false);

    // 안드로이드 뒤로·밀어 닫기도 막는다.
    const [prevented, onPrevented] = mockPreventRemove.mock.calls.at(-1)!;
    expect(prevented).toBe(true);
    act(() => onPrevented({ data: { action: { type: "GO_BACK" } } }));
    expect(result.current.closeConfirm.visible).toBe(false);

    rerender({ busy: false });
    expect(result.current.waitingToFinish).toBe(false);
    act(() => result.current.requestClose());
    expect(back).toHaveBeenCalledTimes(1);
  });
});
