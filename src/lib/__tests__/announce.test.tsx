import { render } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { useAnnounce } from "../announce";

function Probe({
  message,
  onlyChanges,
}: {
  message?: string;
  onlyChanges?: boolean;
}) {
  useAnnounce(message, { onlyChanges });
  return null;
}

describe("useAnnounce", () => {
  const announce = jest.fn();
  beforeEach(() => {
    announce.mockClear();
    AccessibilityInfo.announceForAccessibilityWithOptions = announce;
  });

  it("reads a message once when it appears and again when it changes", () => {
    const view = render(<Probe />);
    expect(announce).not.toHaveBeenCalled();
    view.rerender(<Probe message="저장했어요" />);
    view.rerender(<Probe message="저장했어요" />);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith("저장했어요", { queue: true });
  });

  it("stays quiet on the first render with onlyChanges", () => {
    const view = render(<Probe message="2026년 12월" onlyChanges />);
    expect(announce).not.toHaveBeenCalled();
    view.rerender(<Probe message="2027년 1월" onlyChanges />);
    expect(announce).toHaveBeenCalledTimes(1);
  });
});
