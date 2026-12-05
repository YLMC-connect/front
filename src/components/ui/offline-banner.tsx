import NetInfo from "@react-native-community/netinfo";
import { onlineManager } from "@tanstack/react-query";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { theme } from "../../constants/theme";
import { AppIcon } from "./app-icon";
import { MotionFadeIn } from "./motion";
import { Text } from "./text";

/** 인터넷 연결 여부. 앱의 react-query onlineManager(NetInfo 연결)를 그대로 따른다. */
export function useIsOnline() {
  return useSyncExternalStore(
    (onChange) => onlineManager.subscribe(onChange),
    () => onlineManager.isOnline(),
  );
}

/** 확인 중 표시가 깜빡이고 사라지지 않게 최소한 이만큼은 보인다 */
const MIN_CHECK_MS = 600;
/** 다시 확인해도 끊겨 있으면 이 시간 동안 '아직 연결되지 않았어요' 를 보인다 */
const STILL_OFFLINE_MS = 2500;

/**
 * 디자인 시스템 OfflineBanner. 인터넷이 끊기면 상단 바 아래에 띄우고,
 * 마지막으로 불러온 내용은 그대로 둔다. 연결이 돌아오면 저절로 사라지고
 * react-query 가 다시 불러온다(refetchOnReconnect).
 * '다시 시도' 를 누르면 확인하는 동안 돌아가는 표시를 보이고, 그래도 끊겨 있으면
 * '아직 연결되지 않았어요' 로 잠시 바꿔 눌렸다는 것을 알린다.
 */
export function OfflineBanner({
  style,
  testID = "offline-banner",
}: {
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const isOnline = useIsOnline();
  const [checking, setChecking] = useState(false);
  const [stillOffline, setStillOffline] = useState(false);
  const mounted = useRef(true);
  const stillOfflineTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(stillOfflineTimer.current);
    };
  }, []);

  const onRetry = async () => {
    if (checking) return;
    clearTimeout(stillOfflineTimer.current);
    setStillOffline(false);
    setChecking(true);
    const [state] = await Promise.all([
      NetInfo.refresh().catch(() => null),
      new Promise((resolve) => setTimeout(resolve, MIN_CHECK_MS)),
    ]);
    if (!mounted.current) return;
    // 판정은 queryClient 의 NetInfo 리스너와 같게: 와이파이에 붙었어도 인터넷이 안 되면 끊김
    const connected =
      Boolean(state?.isConnected) && state?.isInternetReachable !== false;
    // 다시 확인한 결과를 바로 반영한다. 연결됐으면 띠가 사라지고 화면이 다시 불러온다
    onlineManager.setOnline(connected);
    setChecking(false);
    if (!connected) {
      setStillOffline(true);
      stillOfflineTimer.current = setTimeout(() => {
        if (mounted.current) setStillOffline(false);
      }, STILL_OFFLINE_MS);
    }
  };

  if (isOnline) return null;

  return (
    <MotionFadeIn>
      <View
        accessibilityLiveRegion="polite"
        style={[styles.banner, style]}
        testID={testID}
      >
        <AppIcon name="wifi-off" size={18} color={theme.colors.warningIcon} />
        <Text style={styles.text}>
          {stillOffline ? "아직 연결되지 않았어요" : "인터넷 연결이 끊겼어요"}
        </Text>
        <Pressable
          accessibilityLabel={checking ? "연결 확인 중" : "다시 시도"}
          accessibilityRole="button"
          accessibilityState={{ busy: checking, disabled: checking }}
          disabled={checking}
          hitSlop={8}
          onPress={() => void onRetry()}
          style={({ pressed }) => [styles.retry, pressed && styles.pressed]}
          testID={`${testID}-retry`}
        >
          {/* 글자 자리를 유지해 띠 너비가 흔들리지 않게 겹쳐 둔다 */}
          <Text style={[styles.retryText, checking && styles.hidden]}>
            다시 시도
          </Text>
          {checking ? (
            <ActivityIndicator
              color={theme.colors.warningText}
              size="small"
              style={styles.spinner}
              testID={`${testID}-checking`}
            />
          ) : null}
        </Pressable>
      </View>
    </MotionFadeIn>
  );
}

const styles = StyleSheet.create({
  banner: {
    minHeight: theme.size.buttonHeightSm,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing["2"],
    marginHorizontal: theme.layout.screenX,
    marginBottom: theme.spacing["3"],
    paddingLeft: theme.spacing["4"],
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.warningSubtle,
  },
  text: {
    ...theme.typography.label,
    flex: 1,
    fontFamily: theme.font.semibold,
    fontWeight: "normal",
    color: theme.colors.warningText,
  },
  retry: {
    minHeight: theme.size.buttonHeightSm,
    justifyContent: "center",
    paddingHorizontal: theme.spacing["4"],
  },
  pressed: { opacity: theme.opacity.soft },
  hidden: { opacity: 0 },
  spinner: { ...StyleSheet.absoluteFill },
  retryText: {
    ...theme.typography.label,
    fontFamily: theme.font.bold,
    fontWeight: "normal",
    color: theme.colors.warningText,
  },
});
