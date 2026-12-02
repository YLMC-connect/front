import { fireEvent, screen } from "@testing-library/react-native";
import { useFontSizeStore } from "../../src/store/fontSizeStore";
import { renderWithClient } from "../../src/test/renderWithClient";
import DawnPrayerScreen from "../dawn";

describe("DawnPrayerScreen", () => {
  beforeEach(() => {
    useFontSizeStore.setState({ level: "normal" });
  });

  it("changes the font size from the top bar button", () => {
    renderWithClient(<DawnPrayerScreen />);
    fireEvent.press(screen.getByTestId("dawn-font-size"));
    fireEvent.press(screen.getByTestId("dawn-font-size-sheet-option-xlarge"));
    expect(useFontSizeStore.getState().level).toBe("xlarge");
  });
});
