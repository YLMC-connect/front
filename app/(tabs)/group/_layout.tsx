import { Stack } from "expo-router";
import { theme } from "../../../src/constants/theme";
import { useStackAnimation } from "../../../src/hooks/useStackAnimation";

export default function GroupLayout() {
  const stackAnimation = useStackAnimation();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        ...stackAnimation,
        contentStyle: { backgroundColor: theme.colors.bg },
      }}
    />
  );
}
