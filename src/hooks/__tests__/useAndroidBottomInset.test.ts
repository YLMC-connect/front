import { withBottomInset } from "../useAndroidBottomInset";

describe("withBottomInset", () => {
  it("adds the inset to the style's bottom padding", () => {
    expect(withBottomInset({ paddingBottom: 100 }, 24)).toEqual([
      { paddingBottom: 100 },
      { paddingBottom: 124 },
    ]);
    expect(
      withBottomInset([{ paddingBottom: 100 }, { paddingBottom: 120 }], 48),
    ).toEqual([
      [{ paddingBottom: 100 }, { paddingBottom: 120 }],
      { paddingBottom: 168 },
    ]);
  });

  it("returns the style unchanged when there is no inset (iOS)", () => {
    const style = { paddingBottom: 100 };
    expect(withBottomInset(style, 0)).toBe(style);
  });
});
