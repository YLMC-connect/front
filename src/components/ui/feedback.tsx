import { AppIcon } from "@/components/ui/app-icon";
import { useState, type ComponentProps } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Text } from "@/components/ui/text";
import Animated, {
  interpolate,
  useAnimatedStyle,
} from "react-native-reanimated";
import { theme } from "../../constants/theme";
import { useAnnounce } from "../../lib/announce";
import { AppText } from "./app-text";
import { Button } from "./buttons";
import { isNetworkError } from "../../lib/apiErrorMessage";
import { MotionPressable, useMotionPresence } from "./motion";
import { useIsOnline } from "./offline-banner";

type IconName = ComponentProps<typeof AppIcon>["name"];

/**
 * 빈 화면·오류의 크기 2단.
 * - full: 화면 전체(아이콘 64 + 제목 20 + 설명 17 + 주 버튼 52).
 * - section: 카드·섹션 안(아이콘 없이 회색 상자 한 줄 + 오른쪽 글자 버튼).
 */
export type StateSize = "full" | "section";

export const NETWORK_ERROR_TITLE = "인터넷 연결이 끊겼어요";
export const LOAD_ERROR_TITLE = "불러오지 못했어요";

export type EmptyProps = {
  title: string;
  /** 전체용에서만 보인다. 섹션용은 한 줄 문구(title)만 쓴다. */
  description?: string;
  /** 전체용에서만 보인다. */
  icon?: IconName;
  size?: StateSize;
  /** 할 일 버튼(전체용: 주 버튼 52, 섹션용: 오른쪽 글자 버튼). */
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** 섹션용 회색 상자 오른쪽 글자 버튼: 파랑 글자 15 + ›, 누름 높이 44. */
function SectionAction({
  label,
  onPress,
  testID,
}: {
  label: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <MotionPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.sectionAction}
      testID={testID}
    >
      <AppText variant="label" weight="semibold" tone="brand">
        {label}
      </AppText>
      <AppIcon
        name="chevron-right"
        size={16}
        color={theme.colors.primaryStrong}
      />
    </MotionPressable>
  );
}

function SectionState({
  text,
  actionLabel,
  onAction,
  style,
  testID,
}: {
  text: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  return (
    <View style={[styles.section, style]} testID={testID}>
      <AppText
        variant="label"
        tone="muted"
        numberOfLines={2}
        style={styles.sectionText}
      >
        {text}
      </AppText>
      {actionLabel && onAction ? (
        <SectionAction
          label={actionLabel}
          onPress={onAction}
          testID={testID ? `${testID}-action` : undefined}
        />
      ) : null}
    </View>
  );
}

export function Empty({
  title,
  description,
  icon = "inbox",
  size = "full",
  actionLabel,
  onAction,
  style,
  testID,
}: EmptyProps) {
  if (size === "section") {
    return (
      <SectionState
        text={title}
        actionLabel={actionLabel}
        onAction={onAction}
        style={style}
        testID={testID}
      />
    );
  }

  return (
    <View style={[styles.state, style]} testID={testID}>
      <View style={styles.stateIcon}>
        <AppIcon name={icon} size={32} color={theme.colors.primaryStrong} />
      </View>
      <AppText variant="heading" style={styles.stateTitle}>
        {title}
      </AppText>
      {description ? (
        <AppText variant="body" tone="muted" style={styles.stateText}>
          {description}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <View style={styles.stateActionWrap}>
          <Button
            size="dialog"
            onPress={onAction}
            testID={testID ? `${testID}-action` : undefined}
          >
            {actionLabel}
          </Button>
        </View>
      ) : null}
    </View>
  );
}

export const EmptyState = Empty;

/**
 * 오류 제목의 원인 낱말. 인터넷이 끊겼거나(onlineManager) 요청이 네트워크 오류로
 * 실패했으면 '인터넷 연결이 끊겼어요', 그 밖에는 '불러오지 못했어요'.
 */
export function useErrorTitle(error?: unknown) {
  const isOnline = useIsOnline();
  return !isOnline || isNetworkError(error)
    ? NETWORK_ERROR_TITLE
    : LOAD_ERROR_TITLE;
}

export function ErrorState({
  title: titleProp,
  message = "잠시 후 다시 시도해주세요.",
  onRetry,
  error,
  size = "full",
  style,
  testID,
}: {
  /** 제목. 비우면 원인(인터넷 끊김·불러오지 못함)으로 정한다. */
  title?: string;
  /** 전체용 설명. 섹션용은 원인 제목 한 줄만 보인다. */
  message?: string;
  onRetry?: () => void;
  /** 실패한 요청의 오류. 네트워크 오류면 제목이 '인터넷 연결이 끊겼어요'. */
  error?: unknown;
  size?: StateSize;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const causeTitle = useErrorTitle(error);
  const title = titleProp ?? causeTitle;

  if (size === "section") {
    return (
      <SectionState
        text={title}
        actionLabel={onRetry ? "다시 시도" : undefined}
        onAction={onRetry}
        style={style}
        testID={testID}
      />
    );
  }

  return (
    <View style={[styles.state, style]} testID={testID}>
      <View style={[styles.stateIcon, styles.errorStateIcon]}>
        <AppIcon
          name={title === NETWORK_ERROR_TITLE ? "wifi-off" : "error-outline"}
          size={32}
          color={theme.colors.dangerIcon}
        />
      </View>
      <AppText variant="heading" style={styles.stateTitle}>
        {title}
      </AppText>
      <AppText variant="body" tone="muted" style={styles.stateText}>
        {message}
      </AppText>
      {onRetry ? (
        <View style={styles.stateActionWrap}>
          <Button
            size="dialog"
            icon="sync"
            onPress={onRetry}
            testID={testID ? `${testID}-retry` : undefined}
          >
            다시 시도
          </Button>
        </View>
      ) : null}
    </View>
  );
}

export function SuccessState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.state}>
      <View style={[styles.stateIcon, styles.successStateIcon]}>
        <AppIcon name="check" size={36} color={theme.colors.successIcon} />
      </View>
      <AppText variant="heading" style={styles.stateTitle}>
        {title}
      </AppText>
      {description ? (
        <AppText variant="label" tone="muted" style={styles.stateText}>
          {description}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <View style={styles.stateActionWrap}>
          <Button variant="secondary" onPress={onAction}>
            {actionLabel}
          </Button>
        </View>
      ) : null}
    </View>
  );
}

export function Toast({
  message,
  offset = 28,
  icon = "check",
}: {
  message?: string;
  offset?: number;
  icon?: IconName;
}) {
  const [content, setContent] = useState(message);
  if (message && message !== content) {
    setContent(message);
  }
  useAnnounce(message);
  // 16px 아래에서 느림(300ms)으로 올라오고, 사라질 때는 60%(180ms).
  const { mounted, progress } = useMotionPresence(Boolean(message), {
    duration: theme.motion.duration.slow,
  });
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      {
        translateY: interpolate(
          progress.value,
          [0, 1],
          [theme.motion.distance.lg, 0],
        ),
      },
    ],
  }));

  if (!mounted) return null;
  return (
    <Animated.View
      testID="motion-toast"
      accessibilityLiveRegion="polite"
      style={[styles.toast, { bottom: offset }, animatedStyle]}
    >
      <AppIcon name={icon} size={18} color={theme.colors.successIcon} />
      <Text style={styles.toastText}>{content}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  state: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 88,
    gap: 12,
  },
  stateIcon: {
    width: 64,
    height: 64,
    borderRadius: theme.radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primarySubtle,
  },
  stateTitle: {
    textAlign: "center",
  },
  stateText: {
    textAlign: "center",
  },
  stateActionWrap: {
    marginTop: theme.spacing["1"],
  },
  section: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing["2"],
    padding: theme.spacing["4"],
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceSubtle,
  },
  sectionText: {
    flex: 1,
  },
  sectionAction: {
    minHeight: theme.size.buttonHeightSm,
    // 회색 상자 안쪽 16 위아래로 44 누름 영역이 넘치지 않게 겹쳐 둔다.
    marginVertical: -theme.spacing["3"],
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing["1"],
  },
  errorStateIcon: {
    backgroundColor: theme.colors.dangerSubtle,
  },
  successStateIcon: {
    backgroundColor: theme.colors.successSubtle,
  },
  toast: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: theme.zIndex.toast,
    minHeight: 52,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing["4"],
    paddingVertical: theme.spacing["3"],
    ...theme.shadow.lg,
  },
  toastText: {
    ...theme.typography.label,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.medium,
    flex: 1,
  },
});
