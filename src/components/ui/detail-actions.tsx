import { AppIcon, type AppIconName } from "@/components/ui/app-icon";
import { StyleSheet } from "react-native";
import { Text } from "@/components/ui/text";
import { theme } from "../../constants/theme";
import { MotionPressable } from "./motion";

type DetailActionProps = {
  icon: AppIconName;
  label: string;
  danger?: boolean;
  onPress?: () => void;
  testID?: string;
  accessibilityLabel?: string;
};

export function DetailAction({
  icon,
  label,
  danger = false,
  onPress,
  testID,
  accessibilityLabel,
}: DetailActionProps) {
  const color = danger ? theme.colors.dangerText : theme.colors.text;

  return (
    <MotionPressable
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={styles.action}
    >
      <AppIcon name={icon} size={18} color={color} />
      <Text style={[styles.actionText, danger ? styles.dangerText : null]}>
        {label}
      </Text>
    </MotionPressable>
  );
}

/**
 * 상세 화면의 작은 행동(댓글·공지 수정/삭제 등). 공통 글자 버튼 모양:
 * 바탕 없이 파랑 글자 15 + ›, 누름 영역 높이 44. 위험(삭제)은 빨강 글자에 › 없이.
 * `icon` 은 예전 호출과 맞추려고 받기만 한다(글자 버튼은 앞 아이콘을 두지 않는다).
 */
export function DetailMiniAction({
  label,
  danger = false,
  onPress,
  testID,
  accessibilityLabel,
}: DetailActionProps) {
  const color = danger ? theme.colors.dangerText : theme.colors.primaryStrong;

  return (
    <MotionPressable
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={onPress ? "button" : undefined}
      onPress={onPress}
      style={styles.miniAction}
    >
      <Text style={[styles.miniActionText, { color }]}>{label}</Text>
      {danger ? null : (
        <AppIcon
          name="chevron-right"
          size={18}
          color={color}
          testID={testID ? `${testID}-chevron` : undefined}
        />
      )}
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  action: {
    flex: 1,
    minHeight: 44,
    borderRadius: theme.radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  actionText: {
    ...theme.typography.label,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.semibold,
  },
  dangerText: {
    color: theme.colors.dangerText,
  },
  miniAction: {
    minHeight: theme.layout.touchTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing["1"],
  },
  miniActionText: {
    ...theme.typography.label,
    fontFamily: theme.font.semibold,
    fontWeight: "normal",
  },
});
