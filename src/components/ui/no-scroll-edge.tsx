import type { ComponentProps, ReactElement, Ref } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { ScrollViewMarker } from "react-native-screens/experimental";
import { NO_SCROLL_EDGE_EFFECTS } from "../../constants/scrollEdge";

/**
 * iOS 26+ 스크롤 가장자리 효과(상태 표시줄 아래 흐림 띠)를 이 스크롤에서 끈다.
 * 화면 옵션 `scrollEdgeEffects` 는 화면이 열릴 때 이미 그려진 스크롤에만 적용돼,
 * 로딩 화면 뒤에 그리는 스크롤에는 효과가 남아 상단바 유리 아래로 가로선이 비친다.
 * 그래서 스크롤을 직접 감싸 스크롤이 생길 때마다 끈다. 자식은 세로 ScrollView·FlatList 하나여야 한다.
 */
export function NoScrollEdge({
  children,
  style,
}: {
  children: ReactElement;
  style?: StyleProp<ViewStyle>;
}) {
  if (Platform.OS !== "ios") return children;
  return (
    <ScrollViewMarker
      scrollEdgeEffects={NO_SCROLL_EDGE_EFFECTS}
      style={[styles.fill, style]}
    >
      {children}
    </ScrollViewMarker>
  );
}

/** 화면 본문 세로 스크롤. `ScrollView` 와 같고, iOS 스크롤 가장자리 효과만 끈다(`NoScrollEdge`). */
export function PageScrollView({
  ref,
  ...props
}: ComponentProps<typeof ScrollView> & { ref?: Ref<ScrollView> }) {
  return (
    <NoScrollEdge>
      <ScrollView ref={ref} {...props} />
    </NoScrollEdge>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
