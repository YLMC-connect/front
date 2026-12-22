import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import { AppText } from "./app-text";

/** 얇은 막대(4px). 글자는 아래 BarFooter 로 따로 둔다. */
export function ThinBar({
  value,
  tone = "primary",
  label,
  testID,
}: {
  /** 0~100 */
  value: number;
  tone?: "primary" | "danger";
  /** 읽기 도구용 이름 */
  label: string;
  testID?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
      style={styles.track}
      testID={testID}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${clamped}%`,
            backgroundColor:
              tone === "danger"
                ? theme.colors.dangerIcon
                : theme.colors.primary,
          },
        ]}
      />
    </View>
  );
}

/** 막대 아래 양끝 글: 왼쪽 회색, 오른쪽 강조(선택). */
export function BarFooter({
  left,
  right,
  rightTone = "brand",
}: {
  left?: string;
  right?: string;
  rightTone?: "brand" | "danger" | "muted";
}) {
  if (!left && !right) return null;
  return (
    <View style={styles.footer}>
      <AppText variant="caption" tone="muted" numberOfLines={1}>
        {left ?? ""}
      </AppText>
      {right ? (
        <AppText
          variant="caption"
          weight={rightTone === "muted" ? undefined : "semibold"}
          tone={rightTone}
          numberOfLines={1}
        >
          {right}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 4,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surfaceSubtle,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: theme.radius.full,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: theme.spacing[2],
    marginTop: theme.spacing[1],
  },
});
