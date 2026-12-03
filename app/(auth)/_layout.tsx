import { Stack } from "expo-router";
import { Platform } from "react-native";
import { useStackAnimation } from "../../src/hooks/useStackAnimation";

export default function AuthLayout() {
  const stackAnimation = useStackAnimation();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        ...stackAnimation,
        // 웹은 밀기 대신 흐려졌다 나타남.
        ...(Platform.OS === "web" ? { animation: "fade" as const } : null),
      }}
    />
  );
}
