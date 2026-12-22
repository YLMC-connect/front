import type { Ref } from "react";
import {
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  type StyleProp,
  type TextProps,
  type TextInputProps,
  type TextStyle,
} from "react-native";
import { fontFamilyForWeight } from "../../constants/fonts";
import {
  MAX_FONT_SCALE,
  scaledTextOverride,
  useAppFontScale,
  useSystemFontScale,
} from "../../lib/fontScale";

/**
 * 굵기(fontWeight)에 맞는 Pretendard 파일을 고른다. RN 은 글꼴 하나로 굵기를 만들지 못해
 * 굵기마다 다른 글꼴 이름을 쓰고 fontWeight 는 normal 로 둔다. fontFamily 를 직접 주면 그대로 둔다.
 */
function withAppFont(
  style: StyleProp<TextStyle>,
  scale = 1,
): StyleProp<TextStyle> {
  const flat = StyleSheet.flatten(style);
  // 마이페이지 글씨 크기 설정 배율(기본이면 null).
  const scaled = scaledTextOverride(style, scale);
  if (flat?.fontFamily) return scaled ? [style, scaled] : style;
  return [
    style,
    { fontFamily: fontFamilyForWeight(flat?.fontWeight), fontWeight: "normal" },
    scaled,
  ];
}

/** react-native Text 와 같고, 글꼴만 Pretendard 로 맞춘다. */
export function Text({ style, ...props }: TextProps) {
  const scale = useAppFontScale();
  const systemScale = useSystemFontScale();
  return (
    <RNText
      key={systemScale}
      // 시스템 배율에만 걸리는 상한이라 앱 배율만큼 나눠, 곱한 값이 MAX_FONT_SCALE 을 넘지 않게 한다.
      maxFontSizeMultiplier={MAX_FONT_SCALE / scale}
      {...props}
      style={withAppFont(style, scale)}
    />
  );
}

/** react-native TextInput 과 같고, 글꼴만 Pretendard 로 맞춘다. */
export function TextInput({
  style,
  ...props
}: TextInputProps & { ref?: Ref<RNTextInput> }) {
  const scale = useAppFontScale();
  return (
    <RNTextInput
      maxFontSizeMultiplier={MAX_FONT_SCALE / scale}
      {...props}
      style={withAppFont(style, scale)}
    />
  );
}

/** ref 타입은 react-native TextInput 그대로(useRef<TextInput>). */
// eslint-disable-next-line @typescript-eslint/no-redeclare -- 값(컴포넌트)과 같은 이름의 ref 타입
export type TextInput = RNTextInput;
