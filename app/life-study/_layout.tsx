import { Stack } from "expo-router";
import { theme } from "../../src/constants/theme";
import { useStackAnimation } from "../../src/hooks/useStackAnimation";
import { NO_SCROLL_EDGE_EFFECTS } from "../../src/constants/scrollEdge";

/**
 * 삶공부는 탭이 아니라 더보기에서 여는 루트 화면이다(탭 막대 위에 쌓이고 뒤로 누르면 온 곳으로 간다).
 * 링크·알림으로 상세(/life-study/1 등)를 바로 열어도 아래에 목록을 깐다.
 */
export const unstable_settings = { initialRouteName: "index" };

export default function LifeStudyLayout() {
  const stackAnimation = useStackAnimation();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        scrollEdgeEffects: NO_SCROLL_EDGE_EFFECTS,
        ...stackAnimation,
        contentStyle: { backgroundColor: theme.colors.bg },
      }}
    />
  );
}
