/**
 * Pretendard weights used across the app.
 * On native, each weight is a separate font family name (RN does not
 * synthesize bold from a single family reliably).
 */
export const appFont = {
  regular: "Pretendard-Regular",
  medium: "Pretendard-Medium",
  semibold: "Pretendard-SemiBold",
  bold: "Pretendard-Bold",
} as const;

/** Map RN fontWeight token strings to Pretendard family names. */
export function fontFamilyForWeight(
  weight: string | number | undefined,
): string {
  const value = String(weight ?? "400");
  if (value === "700" || value === "800" || value === "bold") {
    return appFont.bold;
  }
  if (value === "600" || value === "semibold") {
    return appFont.semibold;
  }
  if (value === "500" || value === "medium") {
    return appFont.medium;
  }
  return appFont.regular;
}
