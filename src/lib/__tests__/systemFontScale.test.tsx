import { act, render, screen } from "@testing-library/react-native";
import { Dimensions, PixelRatio } from "react-native";
import { AppText } from "../../components/ui/app-text";

/** 폰 글씨 크기를 앱을 켜 둔 채 바꾸면, 예전 크기로 잰 자리에 남아 잘리지 않게 글자를 새로 그린다. */
it("redraws text after the phone's font size changes while the app is open", () => {
  jest.useFakeTimers();
  const change = jest.spyOn(Dimensions, "addEventListener");
  render(<AppText testID="text">내 기도방</AppText>);
  const before = screen.getByTestId("text");
  const notify = change.mock.calls[0][1] as () => void;

  // 크기가 그대로인 변화(화면 돌리기)에는 새로 그리지 않는다
  act(() => {
    notify();
    jest.advanceTimersByTime(300);
  });
  expect(screen.getByTestId("text")).toBe(before);

  jest.spyOn(PixelRatio, "getFontScale").mockReturnValue(1.5);
  act(() => {
    notify();
    jest.advanceTimersByTime(300);
  });
  expect(screen.getByTestId("text")).not.toBe(before);
  jest.useRealTimers();
});
