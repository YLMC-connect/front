import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AnimatedSplash } from "../src/components/auth/AnimatedSplash";
import { markSplashDone } from "../src/lib/splashState";
import { AuthRouteNavigator } from "../src/components/auth/AuthRouteNavigator";
import { appFontAssets } from "../src/constants/fontAssets";
import { theme } from "../src/constants/theme";
import { queryClient } from "../src/lib/queryClient";
import { reportTouchEnd, reportTouchMove } from "../src/lib/touchGaze";
import { initSentry, wrapWithSentry } from "../src/lib/sentry";
import { installNavigationGuard } from "../src/lib/navigationGuard";
import { restoreAuthSession } from "../src/services/authService";
import { useAuthStore } from "../src/store/authStore";

initSentry();
// 빠르게 두 번 눌러 같은 화면이 두 번 열리지 않게 모든 화면 이동에 짧은 잠금을 건다.
installNavigationGuard();
// 시스템 스플래시는 AnimatedSplash 가 그려진 뒤 그쪽에서 내린다.
SplashScreen.preventAutoHideAsync().catch(() => undefined);

// 화면 오류는 한국어 화면으로 보이고 Sentry 에 남긴다(기본 화면은 영어이고 Sentry 로 가지 않는다).
export { AppErrorBoundary as ErrorBoundary } from "../src/components/layout/AppErrorBoundary";

function RootLayout() {
  const [fontsLoaded] = useFonts(appFontAssets);
  const authStatus = useAuthStore((state) => state.status);
  const [splashDone, setSplashDone] = useState(false);
  const hideSplash = useCallback(() => {
    setSplashDone(true);
    markSplashDone();
  }, []);

  return (
    // 터치를 지켜보기만 하고(응답자를 가로채지 않음) 로고 눈이 누른 곳을 보게 넘긴다.
    <View
      style={styles.root}
      onTouchStart={reportTouchMove}
      onTouchMove={reportTouchMove}
      onTouchEnd={reportTouchEnd}
      onTouchCancel={reportTouchEnd}
    >
      {fontsLoaded ? (
        <GestureHandlerRootView style={styles.root}>
          <QueryClientProvider client={queryClient}>
            <AuthSessionBootstrap />
            <SafeAreaProvider>
              <StatusBar style="dark" />
              <AuthRouteNavigator />
            </SafeAreaProvider>
          </QueryClientProvider>
        </GestureHandlerRootView>
      ) : (
        <View style={styles.boot}>
          <ActivityIndicator color={theme.colors.primary} />
        </View>
      )}
      {/* 로고 애니메이션을 끝까지 보여 준 뒤, 글꼴·로그인 확인까지 끝나면 걷어 낸다. */}
      {splashDone ? null : (
        <AnimatedSplash
          ready={fontsLoaded && authStatus !== "restoring"}
          fontsReady={fontsLoaded}
          onDone={hideSplash}
        />
      )}
    </View>
  );
}

export default wrapWithSentry(RootLayout);

const styles = StyleSheet.create({
  root: { flex: 1 },
  boot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.bg,
  },
});

function AuthSessionBootstrap() {
  useEffect(() => {
    restoreAuthSession().catch(() => undefined);
  }, []);

  return null;
}
