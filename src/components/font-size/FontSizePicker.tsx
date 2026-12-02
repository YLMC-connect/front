import { StyleSheet, View, type ViewStyle } from "react-native";
import { AppText, MotionPressable } from "../ui";
import { theme } from "../../constants/theme";
import {
  FONT_SIZE_OPTIONS,
  useFontSizeStore,
  type FontSizeLevel,
} from "../../store/fontSizeStore";

/** 칸 안 "가" 견본의 기준 크기. 단계 배율을 곱해 크기 차이를 바로 보여 준다. */
const SAMPLE_BASE = theme.typography.heading.fontSize;

/**
 * 글씨 크기 세 단계(기본·크게·아주 크게)를 그 자리에서 바로 고르는 3칸.
 * 누르면 곧바로 저장되고 앱 글자에 적용된다.
 */
export function FontSizePicker({
  testIDPrefix = "font-size",
  onChange,
  style,
}: {
  testIDPrefix?: string;
  onChange?: (level: FontSizeLevel) => void;
  style?: ViewStyle;
}) {
  const level = useFontSizeStore((state) => state.level);
  const setLevel = useFontSizeStore((state) => state.setLevel);

  return (
    <View accessibilityRole="radiogroup" style={[styles.row, style]}>
      {FONT_SIZE_OPTIONS.map((option) => {
        const selected = option.key === level;
        return (
          <MotionPressable
            key={option.key}
            accessibilityRole="radio"
            accessibilityLabel={`글씨 크기 ${option.label}`}
            accessibilityState={{ checked: selected, selected }}
            onPress={() => {
              setLevel(option.key);
              onChange?.(option.key);
            }}
            style={({ pressed }) => [
              styles.cell,
              selected && styles.cellSelected,
              pressed && styles.cellPressed,
            ]}
            testID={`${testIDPrefix}-${option.key}`}
          >
            <View style={styles.sampleBox}>
              {/* 견본은 그 단계 크기 그대로 보여 준다(지금 설정을 겹쳐 곱하지 않는다). */}
              <AppText
                scaleWithSetting={false}
                weight="bold"
                tone={selected ? "brand" : "primary"}
                style={{
                  fontSize: Math.round(SAMPLE_BASE * option.scale),
                  lineHeight: Math.round(SAMPLE_BASE * option.scale * 1.3),
                }}
              >
                가
              </AppText>
            </View>
            <AppText
              variant="caption"
              weight={selected ? "semibold" : "medium"}
              tone={selected ? "brand" : "muted"}
              numberOfLines={1}
            >
              {option.label}
            </AppText>
          </MotionPressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: theme.spacing["2"],
  },
  cell: {
    flex: 1,
    minHeight: theme.layout.touchTarget,
    alignItems: "center",
    justifyContent: "flex-end",
    gap: theme.spacing["1"],
    paddingVertical: theme.spacing["3"],
    paddingHorizontal: theme.spacing["1"],
    borderRadius: theme.radius.sm,
    borderWidth: 2,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  cellSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primarySubtle,
  },
  cellPressed: {
    opacity: theme.opacity.soft,
  },
  sampleBox: {
    minHeight: Math.round(SAMPLE_BASE * 1.3 * 1.3),
    justifyContent: "flex-end",
  },
});
