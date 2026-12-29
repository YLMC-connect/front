import { Stack } from "expo-router";
import { NO_SCROLL_EDGE_EFFECTS } from "../../src/constants/scrollEdge";
import { theme } from "../../src/constants/theme";
import { useStackAnimation } from "../../src/hooks/useStackAnimation";

export const unstable_settings = { initialRouteName: "index" };

/** 승인 전에 열 수 있는 화면은 안내와 회원 탈퇴뿐이다. */
export default function PendingApprovalLayout() {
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
