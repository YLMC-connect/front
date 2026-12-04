import type { ErrorBoundaryProps } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import { captureRenderError } from "../../lib/sentry";
import { ErrorState } from "../ui/feedback";

/**
 * 화면을 그리다 난 오류를 받는 앱 전체 오류 화면. expo-router 기본 화면(영어·오류 내용 노출)을 대신한다.
 * 오류 경계가 잡은 오류는 Sentry 전역 처리기로 가지 않으므로 여기서 직접 보낸다.
 * 루트 레이아웃 밖에서 그려질 수 있다. ErrorState 는 SafeArea·Query·제스처 Provider 가 없어도 그려진다.
 */
export function AppErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    captureRenderError(error);
  }, [error]);

  return (
    <View style={styles.root} testID="app-error-boundary">
      <ErrorState
        title="화면을 여는 중에 문제가 생겼어요"
        message={"다시 시도해 주세요.\n계속 같으면 앱을 껐다가 다시 켜 주세요."}
        onRetry={() => void retry()}
        testID="app-error-boundary-state"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: theme.colors.bg,
  },
});
