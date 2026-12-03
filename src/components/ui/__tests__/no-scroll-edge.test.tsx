import { render } from "@testing-library/react-native";
import { Platform, Text } from "react-native";
import { NoScrollEdge, PageScrollView } from "../no-scroll-edge";

jest.mock("react-native-screens/experimental", () => {
  const { View } = jest.requireActual("react-native");
  return {
    ScrollViewMarker: (props: Record<string, unknown>) => (
      <View testID="scroll-edge-marker" {...props} />
    ),
  };
});

describe("NoScrollEdge", () => {
  const originalOS = Platform.OS;
  afterEach(() => {
    Platform.OS = originalOS;
  });

  it("iOS 에서는 ScrollViewMarker 로 감싸 네 가장자리 효과를 끈다", () => {
    Platform.OS = "ios";
    const { getByTestId } = render(
      <PageScrollView testID="page-scroll">
        <Text>본문</Text>
      </PageScrollView>,
    );
    const marker = getByTestId("scroll-edge-marker");
    expect(marker.props.scrollEdgeEffects).toEqual({
      top: "hidden",
      bottom: "hidden",
      left: "hidden",
      right: "hidden",
    });
    expect(getByTestId("page-scroll")).toBeTruthy();
  });

  it("Android 에서는 감싸지 않고 자식을 그대로 그린다", () => {
    Platform.OS = "android";
    const { queryByTestId, getByText } = render(
      <NoScrollEdge>
        <Text>본문</Text>
      </NoScrollEdge>,
    );
    expect(queryByTestId("scroll-edge-marker")).toBeNull();
    expect(getByText("본문")).toBeTruthy();
  });
});
