import { AppIcon } from "@/components/ui/app-icon";
import { useEffect, useRef, type ComponentProps } from "react";
import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import { AppText } from "../ui/app-text";
import { BottomSheet } from "../ui/dialog";
import { MotionPressable, motionExitDuration } from "../ui/motion";

type IconName = ComponentProps<typeof AppIcon>["name"];

export type GroupSheetAction = {
  key: string;
  label: string;
  icon: IconName;
  /** 되돌릴 수 없는 동작(삭제·내보내기). 빨간 글자로 맨 아래에 둔다. */
  danger?: boolean;
  onPress: () => void;
};

/**
 * 시트가 다 닫힌 뒤에 고른 동작을 실행한다. 닫히는 시트 위에 확인 창을 바로 띄우면
 * iOS 에서 두 Modal 이 겹쳐 확인 창이 함께 닫힐 수 있어서다.
 */
export const GROUP_SHEET_ACTION_DELAY =
  motionExitDuration(theme.motion.duration.slow) + 40;

/**
 * 소모임 관리·멤버 관리처럼 고를 동작이 여럿일 때 쓰는 시트.
 * 한 줄 = 아이콘 + 글자, 누름 높이 56. 위험 동작은 맨 아래 빨간 글자.
 */
export function GroupActionSheet({
  visible,
  title,
  actions,
  onClose,
  testID = "group-action-sheet",
}: {
  visible: boolean;
  title: string;
  actions: readonly GroupSheetAction[];
  onClose: () => void;
  testID?: string;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  // 위험 동작은 늘 맨 아래로 보낸다(잘못 누르지 않게 다른 동작과 떨어뜨린다).
  const ordered = [
    ...actions.filter((action) => !action.danger),
    ...actions.filter((action) => action.danger),
  ];

  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      <View testID={testID}>
        {ordered.map((action, index) => {
          const color = action.danger
            ? theme.colors.dangerText
            : theme.colors.text;
          return (
            <MotionPressable
              key={action.key}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              onPress={() => {
                onClose();
                if (timer.current) clearTimeout(timer.current);
                timer.current = setTimeout(
                  action.onPress,
                  GROUP_SHEET_ACTION_DELAY,
                );
              }}
              style={({ pressed }) => [
                styles.row,
                index > 0 ? styles.rowBorder : null,
                action.danger && index > 0 ? styles.dangerGap : null,
                pressed ? styles.rowPressed : null,
              ]}
              testID={`${testID}-${action.key}`}
            >
              <AppIcon name={action.icon} size={22} color={color} />
              <AppText
                variant="body"
                weight="semibold"
                tone={action.danger ? "danger" : "primary"}
                style={styles.label}
              >
                {action.label}
              </AppText>
            </MotionPressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
    paddingHorizontal: theme.spacing[2],
    borderRadius: theme.radius.sm,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.surfaceSubtle,
  },
  dangerGap: {
    marginTop: theme.spacing[2],
  },
  rowPressed: {
    backgroundColor: theme.colors.surfaceSubtle,
  },
  label: {
    flex: 1,
  },
});
