import { act, render, screen } from "@testing-library/react-native";
import { AnimatedSplash, SPLASH_TOTAL_MS } from "../AnimatedSplash";

describe("AnimatedSplash", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("plays the whole animation before hiding, even when the app is ready early", () => {
    const onDone = jest.fn();
    render(<AnimatedSplash ready onDone={onDone} />);

    expect(screen.getByTestId("animated-splash")).toBeTruthy();
    act(() => jest.advanceTimersByTime(SPLASH_TOTAL_MS - 1));
    expect(onDone).not.toHaveBeenCalled();

    act(() => jest.advanceTimersByTime(1));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("waits for fonts and session restore after the animation ends", () => {
    const onDone = jest.fn();
    const { rerender } = render(
      <AnimatedSplash ready={false} onDone={onDone} />,
    );

    act(() => jest.advanceTimersByTime(SPLASH_TOTAL_MS * 2));
    expect(onDone).not.toHaveBeenCalled();

    rerender(<AnimatedSplash ready onDone={onDone} />);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("shows the app name under the logo only after fonts are ready", () => {
    const { rerender } = render(
      <AnimatedSplash ready={false} fontsReady={false} onDone={jest.fn()} />,
    );
    expect(
      screen.queryByText("커넥트", { includeHiddenElements: true }),
    ).toBeNull();

    rerender(<AnimatedSplash ready={false} fontsReady onDone={jest.fn()} />);
    expect(
      screen.getByText("커넥트", { includeHiddenElements: true }),
    ).toBeTruthy();
  });
});
