import { fireEvent, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { AppText } from "../../../src/components/ui";
import { useFontSizeStore } from "../../../src/store/fontSizeStore";
import { renderWithClient } from "../../../src/test/renderWithClient";
import FontSizeScreen from "../font-size";

describe("FontSizeScreen", () => {
  beforeEach(() => {
    useFontSizeStore.setState({ level: "normal" });
  });

  it("saves the chosen level and app text grows with it", () => {
    renderWithClient(
      <>
        <FontSizeScreen />
        <AppText testID="probe">본문</AppText>
      </>,
    );
    const sizeOf = () =>
      StyleSheet.flatten(screen.getByTestId("probe").props.style).fontSize;

    expect(sizeOf()).toBe(17);
    fireEvent.press(screen.getByTestId("font-size-xlarge"));
    expect(useFontSizeStore.getState().level).toBe("xlarge");
    expect(sizeOf()).toBe(22);
    expect(
      screen.getByTestId("font-size-xlarge").props.accessibilityState,
    ).toMatchObject({ checked: true });
  });
});
