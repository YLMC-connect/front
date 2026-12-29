import { screen } from "@testing-library/react-native";
import { Platform, Text } from "react-native";
import { theme } from "../../../constants/theme";
import { renderWithClient } from "../../../test/renderWithClient";
import { StickyHeaderScreen } from "../StickyHeaderScreen";

const originalOS = Platform.OS;

function renderOn(os: typeof Platform.OS) {
  Platform.OS = os;
  renderWithClient(
    <StickyHeaderScreen
      title="나눔"
      testID="screen"
      refreshing={false}
      onRefresh={() => undefined}
    >
      <Text>본문</Text>
    </StickyHeaderScreen>,
  );
  return screen.getByTestId("screen-scroll").props.refreshControl.props;
}

describe("StickyHeaderScreen 당겨서 새로고침", () => {
  afterEach(() => {
    Platform.OS = originalOS;
  });

  it("iOS 는 기본 스피너를 숨기고 앱 표시 하나만 보인다", () => {
    expect(renderOn("ios").tintColor).toBe("transparent");
    expect(screen.getByTestId("screen-refresh-indicator")).toBeTruthy();
  });

  it("Android 는 앱 색 기본 스피너 하나만 보인다", () => {
    expect(renderOn("android")).toMatchObject({
      colors: [theme.colors.primary],
      progressBackgroundColor: theme.colors.surface,
    });
    expect(screen.queryByTestId("screen-refresh-indicator")).toBeNull();
  });
});
