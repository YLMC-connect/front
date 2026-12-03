import { Stack } from "expo-router";
import { theme } from "../../../src/constants/theme";
import { useStackAnimation } from "../../../src/hooks/useStackAnimation";
import { NO_SCROLL_EDGE_EFFECTS } from "../../../src/constants/scrollEdge";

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
