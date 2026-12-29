import { StyleSheet, View, type ViewStyle } from "react-native";
import { AppText, MotionPressable } from "../ui";
import { AppIcon } from "../ui/app-icon";
import { theme } from "../../constants/theme";
import {
  FONT_SIZE_OPTIONS,
  useFontSizeStore,
  type FontSizeLevel,
} from "../../store/fontSizeStore";

/** 칸 안 "가" 견본의 기준 크기. 단계 배율을 곱해 크기 차이를 바로 보여 준다. */
const SAMPLE_BASE = theme.typography.heading.fontSize;
/** 세로 목록 예문의 기준 크기(본문). 고른 뒤 본문이 이만큼 커진다는 것을 그대로 보여 준다. */
const LINE_SAMPLE_BASE = theme.typography.body.fontSize;
/** 한 줄 선택 칸 글자의 기준 크기. */
const SEGMENT_BASE = theme.typography.label.fontSize;
/** 세로 목록 줄마다 그 크기로 쓴 예문. */
export const FONT_SIZE_SAMPLE_TEXT = "오늘도 주님과 함께해요";

/**
 * 글씨 크기 세 단계(기본·크게·아주 크게)를 그 자리에서 바로 고른다.
 * 누르면 곧바로 저장되고 앱 글자에 적용된다.
 * - grid(기본): "가" 견본 3칸. 읽는 화면.
 * - segment: 한 줄에 단계 이름 셋. 이름을 그 크기로 쓴다. 내 정보.
 * - list: 단계마다 그 크기로 쓴 예문 한 줄을 세로로 쌓는다. 고른 줄은 옅은 파랑 + ✓. 첫 로그인 안내.
 */
export function FontSizePicker({
  testIDPrefix = "font-size",
  onChange,
  style,
  layout = "grid",
}: {
  testIDPrefix?: string;
  onChange?: (level: FontSizeLevel) => void;
  style?: ViewStyle;
  layout?: "grid" | "list" | "segment";
}) {
  const level = useFontSizeStore((state) => state.level);
  const setLevel = useFontSizeStore((state) => state.setLevel);

  if (layout === "list") {
    return (
      <View accessibilityRole="radiogroup" style={[styles.list, style]}>
        {FONT_SIZE_OPTIONS.map((option) => {
          const selected = option.key === level;
          const size = Math.round(LINE_SAMPLE_BASE * option.scale);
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
                styles.line,
                selected && styles.lineSelected,
                pressed && !selected && styles.linePressed,
              ]}
              testID={`${testIDPrefix}-${option.key}`}
            >
              <View style={styles.lineText}>
                <AppText
                  variant="caption"
                  weight="semibold"
                  tone={selected ? "brand" : "muted"}
                >
                  {option.label}
                </AppText>
                {/* 예문은 그 단계 크기 그대로(지금 설정을 겹쳐 곱하지 않는다). */}
                <AppText
                  scaleWithSetting={false}
                  weight={selected ? "semibold" : "regular"}
                  style={{ fontSize: size, lineHeight: Math.round(size * 1.4) }}
                  testID={`${testIDPrefix}-${option.key}-sample`}
                >
                  {FONT_SIZE_SAMPLE_TEXT}
                </AppText>
              </View>
              {selected ? (
                <AppIcon
                  name="check"
                  size={24}
                  color={theme.colors.primaryStrong}
                />
              ) : null}
            </MotionPressable>
          );
        })}
      </View>
    );
  }

  if (layout === "segment") {
    return (
      <View accessibilityRole="radiogroup" style={[styles.segment, style]}>
        {FONT_SIZE_OPTIONS.map((option) => {
          const selected = option.key === level;
          const size = Math.round(SEGMENT_BASE * option.scale);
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
              style={[
                styles.segmentCell,
                selected && styles.segmentCellSelected,
              ]}
              testID={`${testIDPrefix}-${option.key}`}
            >
              <AppText
                scaleWithSetting={false}
                weight={selected ? "semibold" : "regular"}
                tone={selected ? "brand" : "muted"}
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{ fontSize: size, lineHeight: Math.round(size * 1.4) }}
              >
                {option.label}
              </AppText>
            </MotionPressable>
          );
        })}
      </View>
    );
  }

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
  list: {
    gap: theme.spacing["2"],
  },
  // 보기 카드 모양(흰 바탕 + 1px 테두리, 모서리 16). 고르면 강조 카드(옅은 파랑, 테두리 없음).
  line: {
    minHeight: theme.layout.touchTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing["3"],
    paddingVertical: theme.spacing["4"],
    paddingHorizontal: theme.layout.cardPadding,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  lineSelected: {
    borderColor: theme.colors.primarySubtle,
    backgroundColor: theme.colors.primarySubtle,
  },
  linePressed: {
    backgroundColor: theme.colors.surfaceSubtle,
  },
  lineText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  segment: {
    flexDirection: "row",
    padding: theme.spacing["1"],
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surfaceSubtle,
  },
  segmentCell: {
    flex: 1,
    minHeight: theme.layout.touchTarget,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: theme.spacing["1"],
    borderRadius: theme.radius.full,
  },
  segmentCellSelected: {
    backgroundColor: theme.colors.surface,
  },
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
