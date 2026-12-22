import type { ComponentProps } from "react";
import type { StyleProp, TextStyle } from "react-native";
import { useAnnounce } from "../../lib/announce";
import { AppText } from "./app-text";

/**
 * 화면에 새로 나타나는 오류 글자. 화면 읽기 기능이 저절로 읽게 하는 것(iOS·Android 방식이 다르다)을 함께 묶어,
 * 화면마다 빠뜨리지 않게 한다.
 */
export function ErrorText({
  children,
  style,
  testID,
  weight,
}: {
  children: string;
  style?: StyleProp<TextStyle>;
  testID?: string;
  weight?: ComponentProps<typeof AppText>["weight"];
}) {
  useAnnounce(children);
  return (
    <AppText
      variant="label"
      tone="danger"
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      weight={weight}
      style={style}
      testID={testID}
    >
      {children}
    </AppText>
  );
}
