import { AppIcon } from "@/components/ui/app-icon";
import { Image } from "expo-image";
import { type ComponentProps, type ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Text } from "@/components/ui/text";
import Animated, { FadeInUp, useReducedMotion } from "react-native-reanimated";
import { theme } from "../../constants/theme";
import { MotionPressable } from "./motion";

type IconName = ComponentProps<typeof AppIcon>["name"];

/** 사진 없는 아바타 바탕(avatar-1~6). 이름으로 골라 같은 사람은 늘 같은 색. */
const avatarPalettes = [
  theme.colors.avatar1,
  theme.colors.avatar2,
  theme.colors.avatar3,
  theme.colors.avatar4,
  theme.colors.avatar5,
  theme.colors.avatar6,
] as const;

function avatarColorFor(seed: string | number) {
  if (typeof seed === "number") {
    return avatarPalettes[seed % avatarPalettes.length];
  }

  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }

  return avatarPalettes[hash % avatarPalettes.length];
}

/**
 * 카드 역할 3가지(1단계 확정 "B 역할별 카드"). 모서리 16·안쪽 20 은 셋 다 같다.
 * - view: 흰 바탕 + 1px border, 그림자 없음. 정보를 보여 주기만 하는 카드.
 * - press: 흰 바탕 + 그림자 md + 오른쪽 › (20). 누르면 바탕 surface-subtle, 0.97 로 작아진다.
 * - accent: 옅은 파랑(primary-subtle) 바탕, 테두리·그림자 없음. 화면당 하나만.
 */
export type CardVariant = "view" | "press" | "accent";

const CHEVRON_SIZE = 20;

export function Card({
  children,
  style,
  variant,
  chevron,
  animated = false,
  animationDelay = 0,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole = "button",
  testID,
}: {
  children: ReactNode;
  /** 바깥 여백·안쪽 여백·안쪽 배치만 덧쓴다. 바탕·테두리·그림자·모서리는 variant 가 정한다. */
  style?: StyleProp<ViewStyle>;
  /** 주지 않으면 onPress 가 있을 때 press, 없을 때 view. */
  variant?: CardVariant;
  /** press 카드 오른쪽 ›. 기본은 press 일 때만 보이고, 화면에 이미 화살표가 있으면 false. */
  chevron?: boolean;
  animated?: boolean;
  animationDelay?: number;
  /** 주면 누를 수 있는 카드가 되고, 누르는 동안 0.97 로 작아진다(120ms). */
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityRole?: "button" | "link";
  testID?: string;
}) {
  const reduceMotion = useReducedMotion();
  const role: CardVariant = variant ?? (onPress ? "press" : "view");
  const showChevron = chevron ?? role === "press";
  const surface = cardSurfaceStyles[role];
  const chevronNode = showChevron ? (
    <View pointerEvents="none" style={styles.cardChevron} testID="card-chevron">
      <AppIcon
        name="chevron-right"
        size={CHEVRON_SIZE}
        color={theme.colors.borderStrong}
      />
    </View>
  ) : null;
  const content = (
    <>
      {children}
      {chevronNode}
    </>
  );
  const chevronPad = showChevron ? styles.cardWithChevron : null;
  // animated 이면 바깥 Animated.View 가 여백(style)을 갖고, 안쪽 카드는 모양만 갖는다.
  const ownStyle = animated && onPress ? null : style;

  const body = onPress ? (
    <MotionPressable
      testID={testID}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        surface,
        ownStyle,
        chevronPad,
        pressed && role !== "accent" ? styles.cardPressed : null,
      ]}
    >
      {content}
    </MotionPressable>
  ) : null;

  if (animated) {
    return (
      <Animated.View
        testID={onPress ? undefined : testID}
        entering={
          reduceMotion
            ? undefined
            : FadeInUp.duration(theme.motion.duration.base).delay(
                animationDelay,
              )
        }
        style={onPress ? style : [styles.card, surface, style, chevronPad]}
      >
        {body ?? content}
      </Animated.View>
    );
  }

  return (
    body ?? (
      <View testID={testID} style={[styles.card, surface, style, chevronPad]}>
        {content}
      </View>
    )
  );
}

/**
 * 카드 제목 줄: 제목 + 오른쪽 ›. 카드 아래에 막대가 있으면 카드 가운데 › 가 막대를 안쪽에서 끊으므로,
 * 카드에는 `chevron={false}` 를 주고 이 줄에 › 를 둔다.
 */
export function CardTitleRow({
  children,
  chevron = true,
  style,
}: {
  children: ReactNode;
  chevron?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.cardTitleRow, style]}>
      <View style={styles.cardTitle}>{children}</View>
      {chevron ? (
        <View pointerEvents="none" testID="card-chevron">
          <AppIcon
            name="chevron-right"
            size={CHEVRON_SIZE}
            color={theme.colors.borderStrong}
          />
        </View>
      ) : null}
    </View>
  );
}

export type BadgeTone = keyof typeof badgeTones;

/**
 * 상태 배지(디자인 시스템 Badge): 높이 26, 12/600, 안쪽 4×10, radius-full.
 * 톤은 info·success·warning·danger·neutral. 옛 이름 primary·mute·warn 도 같은 색으로 받는다.
 */
export function Badge({
  children,
  tone = "primary",
  bordered = false,
  solid = false,
  icon,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  /** 글자 앞 아이콘(12, 글자색). 긴급 ⚠·완료 ✓ 처럼 뜻을 더할 때만. */
  icon?: IconName;
  /** 1px border 테두리(neutral 톤에서만 보인다). DetailBadge 호환용. */
  bordered?: boolean;
  /** 진한 primary 바탕 + 흰 글자(소모임장·참여중 강조). 규격 톤 밖이라 호환용으로만 둔다. */
  solid?: boolean;
}) {
  const palette = solid
    ? { bg: theme.colors.primary, fg: theme.colors.onPrimary }
    : badgeTones[tone];
  const showBorder = bordered && !solid && badgeTones[tone] === neutral;

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: palette.bg },
        bordered ? styles.badgeBordered : null,
        showBorder ? styles.badgeBorderVisible : null,
      ]}
    >
      {icon ? <AppIcon name={icon} size={12} color={palette.fg} /> : null}
      <Text style={[styles.badgeText, { color: palette.fg }]}>{children}</Text>
    </View>
  );
}

export function Avatar({
  name,
  size = 40,
  seed,
  uri,
}: {
  name: string;
  size?: number;
  seed?: string | number;
  /** 사진 주소. 불러와지면 이름 글자 위로 200ms 크로스페이드한다. */
  uri?: string | null;
}) {
  const reduceMotion = useReducedMotion();
  // 디자인 시스템 Avatar: 이름 첫 글자 하나(김서연 → 김).
  const initial = name.trim().slice(0, 1) || "?";
  const backgroundColor = avatarColorFor(seed ?? name);
  const fontSize = size * 0.4;
  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2, backgroundColor },
      ]}
    >
      <Text
        numberOfLines={1}
        style={[styles.avatarText, { fontSize, maxWidth: size * 0.88 }]}
      >
        {initial}
      </Text>
      {uri ? (
        <Image
          testID="avatar-image"
          source={{ uri }}
          contentFit="cover"
          transition={reduceMotion ? 0 : theme.motion.duration.base}
          accessibilityIgnoresInvertColors
          style={StyleSheet.absoluteFill}
        />
      ) : null}
    </View>
  );
}

/** 사진이 없을 때 사진 자리 바탕(thumb-1~6). 장식용이라 무늬 없이 단색. */
const thumbPalettes = [
  theme.colors.thumb1,
  theme.colors.thumb2,
  theme.colors.thumb3,
  theme.colors.thumb4,
  theme.colors.thumb5,
  theme.colors.thumb6,
];

export function VisualThumb({
  size = 86,
  seed = 0,
  icon,
  style,
}: {
  size?: number;
  seed?: number;
  icon?: IconName;
  style?: object;
}) {
  const backgroundColor = thumbPalettes[seed % thumbPalettes.length];

  return (
    <View
      style={[
        styles.visualThumb,
        { width: size, height: size, backgroundColor },
        style,
      ]}
    >
      {icon ? (
        <AppIcon
          name={icon}
          size={Math.max(20, size * 0.34)}
          color={theme.colors.textMuted}
        />
      ) : null}
    </View>
  );
}

const coverPalettes = [
  { bg: "#DDE5CD", fg: "#8FA882", tint: "rgba(255,255,255,0.42)" },
  { bg: "#EAE0CB", fg: "#C7B89D", tint: "rgba(255,255,255,0.36)" },
  { bg: "#D4E1D1", fg: "#7E9C8E", tint: "rgba(255,255,255,0.38)" },
  { bg: "#E7D2CB", fg: "#C97C6E", tint: "rgba(255,255,255,0.34)" },
  { bg: "#DEE5D4", fg: "#A6B79A", tint: "rgba(255,255,255,0.36)" },
  { bg: "#D8E5DD", fg: "#7BA194", tint: "rgba(255,255,255,0.38)" },
];

export function VisualCover({
  height = 88,
  seed = 0,
  icon = "groups",
  label,
  style,
}: {
  height?: number;
  seed?: number;
  icon?: IconName;
  label?: string;
  style?: object;
}) {
  const palette = coverPalettes[seed % coverPalettes.length];

  return (
    <View
      style={[
        styles.visualCover,
        { height, backgroundColor: palette.bg },
        style,
      ]}
    >
      <View
        style={[
          styles.coverWave,
          {
            backgroundColor: palette.fg,
            transform: [{ rotate: `${-8 + (seed % 4) * 4}deg` }],
          },
        ]}
      />
      <View style={[styles.coverCircle, { backgroundColor: palette.tint }]} />
      {label ? (
        <View style={styles.coverLabel}>
          <AppIcon name={icon} size={16} color={palette.fg} />
          <Text style={[styles.coverLabelText, { color: palette.fg }]}>
            {label}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, selected ? styles.chipSelected : null]}
    >
      <Text
        style={[styles.chipText, selected ? styles.chipTextSelected : null]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const cardSurfaceStyles = StyleSheet.create({
  view: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  press: {
    backgroundColor: theme.colors.surface,
    ...theme.shadow.md,
  },
  accent: {
    backgroundColor: theme.colors.primarySubtle,
  },
});

const styles = StyleSheet.create({
  card: {
    borderRadius: theme.radius.md,
    padding: theme.layout.cardPadding,
  },
  // 오른쪽 › 자리: 안쪽 20 + 화살표 20 + 간격 8.
  cardWithChevron: {
    paddingRight: theme.layout.cardPadding + CHEVRON_SIZE + theme.spacing[2],
  },
  cardChevron: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: theme.layout.cardPadding,
    justifyContent: "center",
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
  },
  cardTitle: { flex: 1, minWidth: 0 },
  cardPressed: {
    backgroundColor: theme.colors.surfaceSubtle,
  },
  badge: {
    alignSelf: "flex-start",
    minHeight: theme.size.badgeHeight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing["1"],
    borderRadius: theme.radius.full,
    paddingHorizontal: 10,
    paddingVertical: theme.spacing["1"],
  },
  badgeBordered: {
    borderWidth: 1,
    borderColor: "transparent",
    paddingHorizontal: 9,
    paddingVertical: theme.spacing["1"] - 1,
  },
  badgeBorderVisible: {
    borderColor: theme.colors.border,
  },
  badgeText: {
    ...theme.typography.caption,
    fontWeight: theme.fontWeight.semibold,
  },
  avatar: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: theme.colors.text,
    fontWeight: theme.fontWeight.semibold,
    textAlign: "center",
  },
  visualThumb: {
    borderRadius: theme.radius.md,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
  },
  visualCover: {
    borderRadius: theme.radius.md,
    overflow: "hidden",
    position: "relative",
  },
  coverWave: {
    position: "absolute",
    left: -18,
    right: -18,
    bottom: -34,
    height: 76,
    opacity: 0.32,
    borderTopLeftRadius: 60,
    borderTopRightRadius: 80,
  },
  coverCircle: {
    position: "absolute",
    width: 64,
    height: 64,
    borderRadius: 32,
    right: 18,
    top: 12,
    opacity: 0.45,
  },
  coverLabel: {
    position: "absolute",
    left: 14,
    bottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  coverLabelText: {
    ...theme.typography.label,
    fontWeight: theme.fontWeight.bold,
  },
  chip: {
    minHeight: theme.size.chipHeight,
    paddingHorizontal: 14,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.borderButton,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.surface,
  },
  chipSelected: {
    backgroundColor: theme.colors.primarySubtle,
    borderColor: theme.colors.primarySubtle,
  },
  chipText: {
    ...theme.typography.caption,
    color: theme.colors.textMuted,
  },
  chipTextSelected: {
    color: theme.colors.primaryStrong,
    fontWeight: theme.fontWeight.semibold,
  },
});

/**
 * 디자인 시스템 Badge 톤. 옛 이름은 그대로 두고 색만 맞춘다:
 * primary = info, mute = neutral, warn = warning.
 */
const info = { bg: theme.colors.infoSubtle, fg: theme.colors.infoText };
const neutral = { bg: theme.colors.surfaceSubtle, fg: theme.colors.neutral700 };
const warning = {
  bg: theme.colors.warningSubtle,
  fg: theme.colors.warningText,
};
const badgeTones = {
  info,
  neutral,
  warning,
  primary: info,
  mute: neutral,
  warn: warning,
  danger: { bg: theme.colors.dangerSubtle, fg: theme.colors.dangerText },
  success: { bg: theme.colors.successSubtle, fg: theme.colors.successText },
};
