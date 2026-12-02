import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { AppText } from "../../ui";
import { useAuthStore } from "../../../store/authStore";
import { useFontSizeStore } from "../../../store/fontSizeStore";
import { FirstFontSizePrompt } from "../FirstFontSizePrompt";
import { FontSizeButton } from "../FontSizeButton";
import { FontSizePicker } from "../FontSizePicker";

describe("FontSizePicker", () => {
  beforeEach(() => {
    useFontSizeStore.setState({ level: "normal" });
  });

  it("saves the chosen level right away and app text grows with it", () => {
    render(
      <>
        <FontSizePicker />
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
    expect(
      screen.getByTestId("font-size-normal").props.accessibilityState,
    ).toMatchObject({ checked: false });
  });

  it("shows each sample 가 at its own size, not multiplied by the setting", () => {
    useFontSizeStore.setState({ level: "xlarge" });
    render(<FontSizePicker />);
    const sizes = screen
      .getAllByText("가")
      .map((node) => StyleSheet.flatten(node.props.style).fontSize as number);
    expect(sizes[0]).toBeLessThan(sizes[1]);
    expect(sizes[1]).toBeLessThan(sizes[2]);
    expect(sizes[0]).toBe(20);
  });
});

describe("FontSizeButton", () => {
  beforeEach(() => {
    useFontSizeStore.setState({ level: "normal" });
  });

  it("opens the picker sheet and changes the level", () => {
    render(<FontSizeButton testID="reader-font" />);
    expect(screen.queryByTestId("reader-font-sheet-option-large")).toBeNull();
    fireEvent.press(screen.getByTestId("reader-font"));
    fireEvent.press(screen.getByTestId("reader-font-sheet-option-large"));
    expect(useFontSizeStore.getState().level).toBe("large");
  });
});

describe("FirstFontSizePrompt", () => {
  beforeEach(() => {
    useFontSizeStore.setState({ level: "normal", promptSeen: false });
    useAuthStore
      .getState()
      .setAuthenticated({ id: "m1", name: "김은혜", role: "USER" });
  });

  it("asks once after login and never again after closing", () => {
    const view = render(<FirstFontSizePrompt />);
    expect(screen.getByText("글씨 크기를 골라 주세요")).toBeTruthy();

    fireEvent.press(screen.getByTestId("first-font-size-option-large"));
    expect(useFontSizeStore.getState().level).toBe("large");
    fireEvent.press(screen.getByTestId("first-font-size-confirm"));
    expect(useFontSizeStore.getState().promptSeen).toBe(true);

    view.unmount();
    render(<FirstFontSizePrompt />);
    expect(screen.queryByText("글씨 크기를 골라 주세요")).toBeNull();
  });

  it("does not ask before login", () => {
    useAuthStore.getState().setAnonymous();
    render(<FirstFontSizePrompt />);
    expect(screen.queryByText("글씨 크기를 골라 주세요")).toBeNull();
  });
});
