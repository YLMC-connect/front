import { fontScaleForLevel, fontSizeLabel } from "../../store/fontSizeStore";
import { scaleHeightForFont, scaledTextOverride } from "../fontScale";

describe("scaleHeightForFont", () => {
  it("keeps the height at default or smaller font sizes", () => {
    expect(scaleHeightForFont(89, 1)).toBe(89);
    expect(scaleHeightForFont(89, 0.85)).toBe(89);
  });

  it("grows the height with larger font sizes", () => {
    expect(scaleHeightForFont(89, 1.5)).toBe(134);
    expect(scaleHeightForFont(116, 2)).toBe(232);
  });
});

describe("scaledTextOverride", () => {
  it("leaves text alone at the default setting", () => {
    expect(scaledTextOverride({ fontSize: 17, lineHeight: 26 }, 1)).toBeNull();
  });

  it("scales size and line height and keeps missing values missing", () => {
    expect(scaledTextOverride([{ fontSize: 17, lineHeight: 26 }], 1.3)).toEqual(
      {
        fontSize: 22,
        lineHeight: 34,
      },
    );
    expect(scaledTextOverride({ fontSize: 15 }, 1.15)).toEqual({
      fontSize: 17,
    });
    expect(scaledTextOverride({ color: "red" }, 1.3)).toBeNull();
  });
});

describe("font size setting", () => {
  it("maps each level to its scale and label", () => {
    expect(fontScaleForLevel("normal")).toBe(1);
    expect(fontScaleForLevel("large")).toBe(1.15);
    expect(fontScaleForLevel("xlarge")).toBe(1.3);
    expect(fontSizeLabel("xlarge")).toBe("아주 크게");
    expect(fontScaleForLevel(undefined)).toBe(1);
  });
});
