import { headerFadeProgress } from "../MarketHeaderChipContent";

describe("headerFadeProgress", () => {
  // 사진 끝 400, 상단바 높이 44 → 356 부터 400 까지 서서히
  it("stays 0 on the photo and 1 past it", () => {
    expect(headerFadeProgress(0, 400, 44)).toBe(0);
    expect(headerFadeProgress(356, 400, 44)).toBe(0);
    expect(headerFadeProgress(400, 400, 44)).toBe(1);
    expect(headerFadeProgress(900, 400, 44)).toBe(1);
  });

  it("fades gradually over the last header height of the photo", () => {
    expect(headerFadeProgress(378, 400, 44)).toBeCloseTo(0.5);
  });
});
