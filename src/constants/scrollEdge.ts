/**
 * iOS 26+ 의 스크롤 가장자리 효과(UIScrollEdgeEffect)를 끈다. 기본값(automatic)은 상태 표시줄 아래에
 * 본문을 흐리게 깔아, 우리 반투명 상단바 뒤로 비치는 본문이 시계 줄 아래에서 끊겨 가로선처럼 보인다.
 * 상단바 유리는 앱이 직접 그리므로 모든 스택의 screenOptions 에 넣는다.
 */
export const NO_SCROLL_EDGE_EFFECTS = {
  top: "hidden",
  bottom: "hidden",
  left: "hidden",
  right: "hidden",
} as const;
