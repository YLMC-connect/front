import { AppIcon } from "@/components/ui/app-icon";
import { useEffect, type ComponentProps, type ReactNode } from "react";
import { StyleSheet, View, type PressableProps } from "react-native";
import { Text } from "@/components/ui/text";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { theme } from "../../constants/theme";
import { MotionPressable, motionEasing } from "./motion";

type IconName = ComponentProps<typeof AppIcon>["name"];

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "text"
  | "quiet"
  | "danger";

/**
 * 버튼 역할 4단계 + 위험. 변형 이름은 그대로 받고 역할로 묶는다.
 * - main(주): primary — 파랑 꽉 참, 높이 52, 글자 body 17. 화면당 하나.
 * - sub(보조): secondary·outline — 흰 바탕 + 1.5 테두리(border-strong), 높이 48, 글자 label 15.
 * - text(글자): ghost·text — 바탕 없음, 파랑 글자 15 + ›, 누름 영역 44.
 * - quiet(조용한 글자): quiet — 바탕·테두리·› 없음, 회색 글자 15 medium, 누름 영역 44. 로그아웃처럼 덜 눈에 띄어야 하는 동작.
 * - danger(위험): 예전 모양 그대로(높이는 size 를 따른다).
 */
export type ButtonRole = "main" | "sub" | "text" | "quiet" | "danger";

export function buttonRole(variant: ButtonVariant): ButtonRole {
  switch (variant) {
    case "primary":
      return "main";
    case "secondary":
    case "outline":
      return "sub";
    case "ghost":
    case "text":
      return "text";
    case "quiet":
      return "quiet";
    case "danger":
      return "danger";
  }
}

const { colors } = theme;

/** 보조 버튼 테두리 두께. */
const SUB_BORDER_WIDTH = 1.5;

/** 역할별 바탕·눌림·글자 색. */
const roleColors: Record<
  ButtonRole,
  {
    bg: string;
    /** 없으면 눌러도 바탕은 그대로(97% 작아짐만). */
    pressedBg?: string;
    fg: string;
    border?: string;
  }
> = {
  main: {
    bg: colors.primary,
    pressedBg: colors.primaryStrong,
    fg: colors.onPrimary,
  },
  sub: {
    bg: colors.surface,
    pressedBg: colors.surfaceSubtle,
    fg: colors.text,
    border: colors.borderStrong,
  },
  text: {
    bg: "transparent",
    fg: colors.primaryStrong,
  },
  quiet: {
    bg: "transparent",
    fg: colors.textMuted,
  },
  danger: {
    bg: colors.dangerBold,
    pressedBg: colors.dangerPressed,
    fg: colors.onPrimary,
  },
};

/**
 * 알약 버튼. 높이와 글자는 역할(variant)이 정한다: 주 52 · 보조 48 · 글자·조용한 글자 44.
 * `size` 는 위험(danger) 버튼에만 쓰인다(`md` 44, `dialog` 48, `lg` 52). 다른 역할은 받아도 무시한다.
 * 한 화면에 주 버튼(primary)은 하나만 둔다.
 * 비활성은 모양을 그대로 두고 50% 흐리게 한다. 비활성 이유는 버튼이 아니라 화면이 알맞은 자리에 적는다.
 */
export function Button({
  children,
  onPress,
  variant = "primary",
  size = "md",
  disabled,
  loading,
  icon,
  testID,
  accessibilityLabel,
}: {
  children: ReactNode;
  onPress?: () => void;
  variant?: ButtonVariant;
  /** 위험(danger) 버튼 높이. 다른 역할은 무시한다. */
  size?: "md" | "dialog" | "lg";
  disabled?: boolean;
  loading?: boolean;
  icon?: IconName;
  testID?: string;
  /** 처리 중(loading)에도 남는 낭독 이름. 없으면 children 이 문자열일 때 그 문자열. */
  accessibilityLabel?: string;
}) {
  const role = buttonRole(variant);
  const tone = roleColors[role];
  const isDanger = role === "danger";
  // 위험 버튼은 예전처럼 비활성이면 글자를 흐린 색으로, 바탕은 덮개로 바꾼다.
  const fg = isDanger && disabled ? colors.textDisabled : tone.fg;
  const reduceMotion = useReducedMotion();
  // 비활성 정도(0~1). 활성/비활성이 바뀌면 200ms 동안 옮겨 간다.
  const disabledProgress = useSharedValue(disabled ? 1 : 0);
  const disabledCoverStyle = useAnimatedStyle(() => ({
    opacity: disabledProgress.value,
  }));
  const dimStyle = useAnimatedStyle(() => ({
    opacity: 1 - disabledProgress.value * (1 - theme.opacity.disabled),
  }));

  useEffect(() => {
    const target = disabled ? 1 : 0;
    disabledProgress.set(
      reduceMotion
        ? target
        : withTiming(target, {
            duration: theme.motion.duration.base,
            easing: motionEasing.standard,
          }),
    );
  }, [disabled, disabledProgress, reduceMotion]);

  const sizeStyle =
    role === "main"
      ? styles.buttonMain
      : role === "sub"
        ? styles.buttonSub
        : role === "text" || role === "quiet"
          ? styles.buttonText
          : size === "lg"
            ? styles.buttonLg
            : size === "dialog"
              ? styles.buttonDialog
              : styles.buttonMd;
  const textStyle =
    role === "main" || (isDanger && size === "lg")
      ? styles.textLg
      : role === "quiet"
        ? styles.textQuiet
        : styles.textMd;

  return (
    // 비활성 흐림은 바깥 층에서 바탕·테두리·글자를 함께 흐린다(위험 버튼은 예전 덮개 방식).
    <Animated.View
      style={isDanger ? null : dimStyle}
      testID={testID ? `${testID}-dim` : undefined}
    >
      <MotionPressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={
          accessibilityLabel ??
          (typeof children === "string" ? children : undefined)
        }
        accessibilityState={{ disabled: !!disabled, busy: !!loading }}
        disabled={disabled || loading}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          sizeStyle,
          {
            backgroundColor:
              pressed && tone.pressedBg ? tone.pressedBg : tone.bg,
          },
          tone.border
            ? { borderWidth: SUB_BORDER_WIDTH, borderColor: tone.border }
            : null,
        ]}
      >
        {isDanger ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.disabledCover, disabledCoverStyle]}
            testID={testID ? `${testID}-disabled-cover` : undefined}
          />
        ) : null}
        {loading ? (
          <LoadingDots
            color={fg}
            testID={testID ? `${testID}-loading` : undefined}
          />
        ) : (
          <>
            {icon ? <AppIcon name={icon} size={18} color={fg} /> : null}
            <Text style={[textStyle, { color: fg }]}>{children}</Text>
            {role === "text" ? (
              <AppIcon
                name="chevron-right"
                size={18}
                color={fg}
                testID={testID ? `${testID}-chevron` : undefined}
              />
            ) : null}
          </>
        )}
      </MotionPressable>
    </Animated.View>
  );
}

const LOADING_DOT_COUNT = 3;
/** 점 하나가 진해지는(또는 흐려지는) 시간. 다음 점은 그 절반만큼 늦게 시작한다. */
const LOADING_DOT_STEP = 400;

function LoadingDot({
  color,
  index,
  reduceMotion,
  testID,
}: {
  color: string;
  index: number;
  reduceMotion: boolean;
  testID?: string;
}) {
  const opacity = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  useEffect(() => {
    if (reduceMotion) {
      cancelAnimation(opacity);
      opacity.set(1);
      return;
    }
    const dim = theme.opacity.disabled;
    opacity.set(dim);
    opacity.set(
      withDelay(
        index * (LOADING_DOT_STEP / 2),
        withRepeat(
          withSequence(
            withTiming(1, { duration: LOADING_DOT_STEP }),
            withTiming(dim, { duration: LOADING_DOT_STEP }),
          ),
          -1,
        ),
      ),
    );
    return () => cancelAnimation(opacity);
  }, [index, opacity, reduceMotion]);

  return (
    <Animated.View
      style={[styles.loadingDot, { backgroundColor: color }, style]}
      testID={testID}
    />
  );
}

/**
 * 처리 중 표시. 글자 대신 점 세 개가 차례로 진해진다.
 * 동작 줄이기 설정이면 세 점이 모두 보이는 모습으로 멈춘다.
 */
export function LoadingDots({
  color = colors.textMuted,
  testID,
}: {
  color?: string;
  testID?: string;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <View style={styles.loadingDots} testID={testID}>
      {Array.from({ length: LOADING_DOT_COUNT }, (_, index) => (
        <LoadingDot
          key={index}
          color={color}
          index={index}
          reduceMotion={reduceMotion}
          testID={testID ? `${testID}-${index}` : undefined}
        />
      ))}
    </View>
  );
}

/** 탭바(바닥에서 14 + 높이 64) 위 16. */
export const FAB_BOTTOM = 14 + theme.size.tabbarHeight + theme.spacing["4"];

export function FloatingActionButton({
  label,
  icon = "add",
  compact = false,
  style,
  ...pressableProps
}: PressableProps & {
  label: string;
  icon?: IconName;
  compact?: boolean;
}) {
  const fabStyle = StyleSheet.flatten([
    styles.fab,
    compact ? styles.fabCompact : null,
    typeof style === "function" ? undefined : style,
  ]);

  return (
    <MotionPressable
      accessibilityLabel={label}
      accessibilityRole="button"
      {...pressableProps}
      style={fabStyle}
    >
      <AppIcon name={icon} size={18} color={colors.onPrimary} />
      <Text style={styles.fabText}>{label}</Text>
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: theme.radius.full,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: theme.spacing["2"],
  },
  buttonMain: {
    minHeight: theme.size.buttonHeight,
    paddingHorizontal: theme.spacing["6"],
  },
  buttonSub: {
    minHeight: theme.size.inputHeight,
    paddingHorizontal: theme.spacing["5"],
  },
  buttonText: {
    minHeight: theme.layout.touchTarget,
    paddingHorizontal: theme.spacing["2"],
    gap: theme.spacing["1"],
  },
  buttonMd: {
    minHeight: theme.size.buttonHeightSm,
    paddingHorizontal: theme.spacing["5"],
  },
  buttonDialog: {
    minHeight: theme.size.inputHeight,
    paddingHorizontal: theme.spacing["5"],
  },
  buttonLg: {
    minHeight: theme.size.buttonHeight,
    paddingHorizontal: theme.spacing["6"],
  },
  textMd: {
    ...theme.typography.label,
    fontFamily: theme.font.semibold,
    fontWeight: "normal",
  },
  textQuiet: {
    ...theme.typography.label,
    fontFamily: theme.font.medium,
    fontWeight: "normal",
  },
  textLg: {
    ...theme.typography.body,
    fontFamily: theme.font.semibold,
    fontWeight: "normal",
  },
  disabledCover: {
    ...StyleSheet.absoluteFill,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surfaceSubtle,
  },
  loadingDots: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing["1"],
  },
  loadingDot: {
    width: 6,
    height: 6,
    borderRadius: theme.radius.full,
  },
  fab: {
    position: "absolute",
    right: theme.spacing["5"],
    bottom: FAB_BOTTOM,
    zIndex: theme.zIndex.tabbar,
    minWidth: theme.size.fabHeight,
    height: theme.size.fabHeight,
    borderRadius: theme.radius.full,
    paddingLeft: theme.spacing["3"],
    paddingRight: theme.spacing["4"],
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing["2"],
    backgroundColor: theme.colors.primary,
    ...theme.shadow.fab,
  },
  fabCompact: {
    width: theme.size.fabHeight,
    paddingLeft: 0,
    paddingRight: 0,
  },
  fabText: {
    ...theme.typography.caption,
    color: theme.colors.onPrimary,
    fontFamily: theme.font.bold,
    fontWeight: "normal",
  },
});
