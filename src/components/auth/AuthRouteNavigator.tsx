import { Stack } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import { useAuthStore } from "../../store/authStore";
import { FirstFontSizePrompt } from "../font-size/FirstFontSizePrompt";

export function AuthRouteNavigator() {
  const status = useAuthStore((state) => state.status);

  if (status === "restoring") {
    return (
      <View testID="auth-restoring" style={styles.restoring}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }

  const isAuthenticated = status === "authenticated";

  return (
    <>
      <Stack
        initialRouteName={isAuthenticated ? "(tabs)" : "(auth)"}
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.bg },
        }}
      >
        <Stack.Protected guard={!isAuthenticated}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={isAuthenticated}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="dawn"
            options={{ animation: "slide_from_right" }}
          />
          <Stack.Screen
            name="calendar"
            options={{ animation: "slide_from_right" }}
          />
          <Stack.Screen
            name="schedule/[id]"
            options={{ animation: "slide_from_right" }}
          />
          <Stack.Screen
            name="mypage"
            options={{ animation: "slide_from_right" }}
          />
          <Stack.Screen
            name="modal/market-new"
            options={{ presentation: "modal" }}
          />
          <Stack.Screen
            name="modal/group-new"
            options={{ presentation: "modal" }}
          />
          <Stack.Screen
            name="modal/prayer-new"
            options={{ presentation: "modal" }}
          />
        </Stack.Protected>
        <Stack.Screen name="+not-found" options={{ title: "Not Found" }} />
      </Stack>
      {isAuthenticated ? <FirstFontSizePrompt /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  restoring: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.bg,
  },
});
