import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { appFont } from "../../../constants/fonts";
import { MAX_FONT_SCALE } from "../../../lib/fontScale";
import { useFontSizeStore } from "../../../store/fontSizeStore";
import { AppText } from "../app-text";
import { Text, TextInput } from "../text";

const flat = (testID: string) =>
  StyleSheet.flatten(screen.getByTestId(testID).props.style);

describe("Text · TextInput (Pretendard)", () => {
  it("picks the Pretendard file for the weight and resets fontWeight", () => {
    render(
      <>
        <Text testID="regular">본문</Text>
        <Text testID="bold" style={{ fontWeight: "700" }}>
          제목
        </Text>
        <TextInput testID="input" style={{ fontWeight: "500" }} />
      </>,
    );

    expect(flat("regular")).toMatchObject({
      fontFamily: appFont.regular,
      fontWeight: "normal",
    });
    expect(flat("bold")).toMatchObject({
      fontFamily: appFont.bold,
      fontWeight: "normal",
    });
    expect(flat("input")).toMatchObject({ fontFamily: appFont.medium });
  });

  it("resets fontWeight on AppText too when the style sets one", () => {
    render(
      <AppText testID="app-bold" style={{ fontWeight: "700" }}>
        고른 항목
      </AppText>,
    );

    expect(flat("app-bold")).toMatchObject({
      fontFamily: appFont.bold,
      fontWeight: "normal",
    });
  });

  it("keeps a fontFamily the caller set", () => {
    render(
      <Text testID="custom" style={{ fontFamily: appFont.semibold }}>
        버튼
      </Text>,
    );

    expect(flat("custom").fontFamily).toBe(appFont.semibold);
  });

  it("caps the phone setting so both settings together stay within the limit", () => {
    useFontSizeStore.setState({ level: "xlarge" });
    render(
      <>
        <Text testID="text">본문</Text>
        <AppText testID="app-text">본문</AppText>
        <TextInput testID="input" />
      </>,
    );

    for (const testID of ["text", "app-text", "input"]) {
      expect(
        screen.getByTestId(testID).props.maxFontSizeMultiplier * 1.3,
      ).toBeCloseTo(MAX_FONT_SCALE);
    }
    useFontSizeStore.setState({ level: "normal" });
  });
});
