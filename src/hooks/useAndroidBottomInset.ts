import { useContext } from "react";
import {
  Platform,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

/**
 * 안드로이드 하단 시스템 바(제스처 막대·뒤로/홈 버튼) 높이. iOS 는 0.
 *
 * 안드로이드는 화면이 시스템 바 아래까지 그려지므로(edge-to-edge), 바닥에 붙인 탭바·떠 있는 버튼·
 * 하단 고정 바가 시스템 바에 가려진다. 그 요소들의 바닥 위치와 본문 아래 여백에 이 값을 더한다.
 * iOS 는 홈 막대 위로 떠 있게 그린 디자인이라 바꾸지 않는다.
 */
export function useAndroidBottomInset() {
  // 공통 부품(떠 있는 버튼 등)은 안전 영역 공급자 밖에서도 그려질 수 있어, 없으면 0 으로 둔다
  const insets = useContext(SafeAreaInsetsContext);
  return Platform.OS === "android" ? (insets?.bottom ?? 0) : 0;
}

/** 이 버전(Android 15)부터 Modal 창도 시스템 바 아래까지 그려진다(edge-to-edge 강제). */
const ANDROID_MODAL_EDGE_TO_EDGE_API = 35;

/**
 * 바텀시트처럼 Modal 바닥에 붙는 요소에 더할 하단 시스템 바 높이.
 * Android 14 이하의 Modal 은 시스템 바 위에서 끝나므로, 여백이 두 번 들어가지 않게 0 을 준다.
 */
export function useAndroidModalBottomInset() {
  const inset = useAndroidBottomInset();
  return Number(Platform.Version) >= ANDROID_MODAL_EDGE_TO_EDGE_API ? inset : 0;
}

/** 스타일의 아래 여백(paddingBottom)에 안드로이드 하단 시스템 바 높이를 더한다. 0 이면 스타일 그대로. */
export function withBottomInset<T extends ViewStyle>(
  style: StyleProp<T>,
  inset: number,
): StyleProp<T> {
  if (!inset) return style;
  const paddingBottom = StyleSheet.flatten(style)?.paddingBottom;
  return [
    style,
    {
      paddingBottom:
        (typeof paddingBottom === "number" ? paddingBottom : 0) + inset,
    } as T,
  ];
}
