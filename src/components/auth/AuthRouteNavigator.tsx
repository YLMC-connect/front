import { Stack } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import { useStackAnimation } from "../../hooks/useStackAnimation";
import { useAuthStore } from "../../store/authStore";
import { FirstFontSizePrompt } from "../font-size/FirstFontSizePrompt";
import { NO_SCROLL_EDGE_EFFECTS } from "../../constants/scrollEdge";
import { isApprovalBlocked } from "../../lib/memberApproval";
import { logout, restoreAuthSession } from "../../services/authService";
import { Button, ErrorState } from "../ui";

export function AuthRouteNavigator() {
  const status = useAuthStore((state) => state.status);
  const approvalBlocked = useAuthStore((state) =>
    isApprovalBlocked(state.currentUser),
  );
  const stackAnimation = useStackAnimation();

  if (status === "restoring") {
    return (
      <View testID="auth-restoring" style={styles.restoring}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }

  // 저장된 로그인은 있는데 서버에 닿지 못했다. 로그인 화면을 띄우면 로그인이 풀린 것처럼 보이므로 다시 시도를 안내한다.
  if (status === "unavailable") {
    return (
      <View style={styles.restoring}>
        <ErrorState
          message={
            "로그인은 그대로예요.\n인터넷 연결을 확인하고 다시 시도해주세요.\n계속 안 되면 다시 로그인해주세요."
          }
          onRetry={() => void restoreAuthSession().catch(() => undefined)}
          testID="auth-unavailable"
        />
        <Button
          variant="ghost"
          size="dialog"
          // 토큰 삭제가 실패해도 로그인 화면으로는 나간다.
          onPress={() => void logout().catch(() => undefined)}
          testID="auth-unavailable-login"
        >
          다시 로그인
        </Button>
      </View>
    );
  }

  const isAuthenticated = status === "authenticated";
  // 교회가 승인하기 전이거나 거절했으면 안내 화면만 연다.
  const isBlocked = isAuthenticated && approvalBlocked;
  const canUseApp = isAuthenticated && !isBlocked;

  return (
    <>
      <Stack
        initialRouteName={
          canUseApp ? "(tabs)" : isBlocked ? "pending-approval" : "(auth)"
        }
        screenOptions={{
          headerShown: false,
          scrollEdgeEffects: NO_SCROLL_EDGE_EFFECTS,
          contentStyle: { backgroundColor: theme.colors.bg },
        }}
      >
        <Stack.Protected guard={!isAuthenticated}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={isBlocked}>
          <Stack.Screen name="pending-approval" />
        </Stack.Protected>
        <Stack.Protected guard={canUseApp}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="dawn" options={stackAnimation} />
          <Stack.Screen name="calendar" options={stackAnimation} />
          <Stack.Screen name="schedule/[id]" options={stackAnimation} />
          <Stack.Screen name="mypage" options={stackAnimation} />
          <Stack.Screen name="prayer" options={stackAnimation} />
          <Stack.Screen name="life-study" options={stackAnimation} />
          <Stack.Screen
            name="modal/market-new"
            options={{ presentation: "modal" }}
          />
          <Stack.Screen
            name="modal/group-new"
            options={{ presentation: "modal" }}
          />
          <Stack.Screen
            name="modal/volunteer-new"
            options={{ presentation: "modal" }}
          />
          <Stack.Screen
            name="modal/prayer-new"
            options={{ presentation: "modal" }}
          />
        </Stack.Protected>
        <Stack.Screen name="+not-found" options={{ title: "Not Found" }} />
      </Stack>
      {canUseApp ? <FirstFontSizePrompt /> : null}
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
