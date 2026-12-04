import { fireEvent, render, screen } from "@testing-library/react-native";
import { AppErrorBoundary } from "../AppErrorBoundary";
import { captureRenderError } from "../../../lib/sentry";

jest.mock("../../../lib/sentry", () => ({
  captureRenderError: jest.fn(),
}));

describe("AppErrorBoundary", () => {
  it("shows a Korean message without the raw error and reports the error", () => {
    const error = new Error("Cannot read property 'x' of undefined");
    render(<AppErrorBoundary error={error} retry={jest.fn()} />);

    expect(screen.getByText("화면을 여는 중에 문제가 생겼어요")).toBeTruthy();
    expect(screen.queryByText(/Cannot read property/)).toBeNull();
    expect(captureRenderError).toHaveBeenCalledWith(error);
  });

  it("retries when the button is pressed", () => {
    const retry = jest.fn(() => Promise.resolve());
    render(<AppErrorBoundary error={new Error("x")} retry={retry} />);

    fireEvent.press(screen.getByTestId("app-error-boundary-state-retry"));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
