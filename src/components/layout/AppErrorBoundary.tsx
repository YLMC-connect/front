import type { ErrorBoundaryProps } from "expo-router";
import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import { captureRenderError } from "../../lib/sentry";
import { AppIcon } from "../ui/app-icon";
import { AppText } from "../ui/app-text";

/**
 * 화면을 그리다 난 오류를 받는 앱 전체 오류 화면. expo-router 기본 화면(영어·오류 내용 노출)을 대신한다.
 * 오류 경계가 잡은 오류는 Sentry 전역 처리기로 가지 않으므로 여기서 직접 보낸다.
 * 루트 레이아웃 밖에서 그려질 수 있어 SafeArea·Query·제스처 Provider 에 기대지 않는다.
 */
export function AppErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    captureRenderError(error);
  }, [error]);

  return (
    <View style={styles.root} testID="app-error-boundary">
      <View style={styles.icon}>
        <AppIcon
          name="error-outline"
          size={32}
          color={theme.colors.dangerIcon}
        />
      </View>
      <AppText variant="heading" style={styles.title}>
        화면을 여는 중에 문제가 생겼어요
      </AppText>
      <AppText variant="body" tone="muted" style={styles.text}>
        {"다시 시도해 주세요.\n계속 같으면 앱을 껐다가 다시 켜 주세요."}
      </AppText>
      <Pressable
        accessibilityRole="button"
        onPress={() => void retry()}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        testID="app-error-boundary-retry"
      >
        <AppText variant="body" weight="semibold" tone="inverse">
          다시 시도
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    backgroundColor: theme.colors.bg,
  },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.dangerSubtle,
    marginBottom: 20,
  },
  title: { textAlign: "center", marginBottom: 8 },
  text: { textAlign: "center", marginBottom: 28 },
  button: {
    minHeight: 52,
    minWidth: 160,
    paddingHorizontal: 24,
    borderRadius: theme.radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primary,
  },
  pressed: { opacity: 0.8 },
});
