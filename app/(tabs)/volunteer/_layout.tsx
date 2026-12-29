import { Stack } from "expo-router";
import { theme } from "../../../src/constants/theme";
import { useStackAnimation } from "../../../src/hooks/useStackAnimation";
import { NO_SCROLL_EDGE_EFFECTS } from "../../../src/constants/scrollEdge";

/**
 * 링크·알림으로 상세(/volunteer/1 등)를 바로 열어도 아래에 목록을 깐다.
 * 없으면 탭 스택에 상세만 남아 뒤로가기가 홈으로 가고, 탭을 다시 눌러도 상세가 보인다.
 */
export const unstable_settings = { initialRouteName: "index" };

export default function VolunteerLayout() {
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
