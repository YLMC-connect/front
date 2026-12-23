import type { ReactNode } from "react";
import {
  StyleSheet,
  Text,
  type StyleProp,
  type TextProps,
  type TextStyle,
} from "react-native";
import { fontFamilyForWeight } from "../../constants/fonts";
import { theme } from "../../constants/theme";
import {
  MAX_FONT_SCALE,
  scaledTextOverride,
  useAppFontScale,
  useSystemFontScale,
} from "../../lib/fontScale";

export type AppTextVariant = keyof typeof theme.typography;
export type AppTextTone =
  | "primary"
  | "muted"
  | "disabled"
  | "brand"
  | "inverse"
  | "danger"
  | "success";

const toneColors: Record<AppTextTone, string> = {
  primary: theme.colors.text,
  muted: theme.colors.textMuted,
  disabled: theme.colors.textDisabled,
  brand: theme.colors.primaryStrong,
  inverse: theme.colors.onPrimary,
  danger: theme.colors.dangerText,
  success: theme.colors.successText,
};

export function AppText({
  children,
  variant = "body",
  tone = "primary",
  weight,
  style,
  scaleWithSetting = true,
  ...textProps
}: TextProps & {
  children?: ReactNode;
  variant?: AppTextVariant;
  tone?: AppTextTone;
  /** 역할의 기본 굵기를 바꿀 때. 카드 제목은 `variant="body" weight="semibold"`. */
  weight?: keyof typeof theme.fontWeight;
  style?: StyleProp<TextStyle>;
  /** false 면 마이페이지 글씨 크기 설정을 곱하지 않는다(설정 화면의 크기 미리보기용). */
  scaleWithSetting?: boolean;
}) {
  const role = theme.typography[variant];
  const flatStyle = StyleSheet.flatten(style);
  const appScale = useAppFontScale();
  const systemScale = useSystemFontScale();
  const resolvedWeight =
    flatStyle?.fontWeight ??
    (weight ? theme.fontWeight[weight] : role.fontWeight);

  return (
    <Text
      key={systemScale}
      // 한국어는 낱글자가 아니라 어절 단위로 줄을 바꾼다(iOS 기본은 글자 단위).
      lineBreakStrategyIOS="hangul-word"
      // 시스템 배율에만 걸리는 상한이라 앱 배율만큼 나눠, 곱한 값이 MAX_FONT_SCALE 을 넘지 않게 한다.
      maxFontSizeMultiplier={MAX_FONT_SCALE / (scaleWithSetting ? appScale : 1)}
      {...textProps}
      style={[
        styles.base,
        role,
        {
          color: toneColors[tone],
          fontFamily: fontFamilyForWeight(resolvedWeight),
          // Weight-specific Pretendard files already encode boldness.
          fontWeight: "normal",
        },
        style,
        // Re-apply family after style so callers' fontWeight still maps correctly.
        // 굵기를 남겨 두면 Android 가 "Pretendard-Bold_bold" 파일을 찾다 시스템 글꼴로 바꾼다.
        flatStyle?.fontWeight
          ? {
              fontFamily: fontFamilyForWeight(flatStyle.fontWeight),
              fontWeight: "normal",
            }
          : null,
        // 마이페이지 글씨 크기 설정 배율(기본이면 null).
        scaleWithSetting ? scaledTextOverride([role, style], appScale) : null,
      ]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    includeFontPadding: false,
  },
});
