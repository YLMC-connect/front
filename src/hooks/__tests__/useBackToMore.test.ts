import { renderHook } from "@testing-library/react-native";
import { useRouter } from "expo-router";
import { useBackToMore } from "../useBackToMore";

describe("useBackToMore", () => {
  it.each([true, false])("돌아갈 곳이 있는지: %s", (canGoBack) => {
    const back = jest.fn();
    const replace = jest.fn();
    jest
      .mocked(useRouter)
      .mockReturnValue({ back, replace, canGoBack: () => canGoBack } as never);
    const { result } = renderHook(() => useBackToMore());
    result.current();
    if (canGoBack) {
      expect(back).toHaveBeenCalledTimes(1);
      expect(replace).not.toHaveBeenCalled();
    } else {
      expect(back).not.toHaveBeenCalled();
      expect(replace).toHaveBeenCalledWith("/more");
    }
  });
});
