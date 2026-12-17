import {
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { MotionPressable } from "../ui";
import { Text } from "../ui/text";
import { theme } from "../../constants/theme";

/** 32 칩 + 위아래 6 → 누르는 곳 44. */
const CHIP_HIT_SLOP = { top: 6, bottom: 6 };

/**
 * 입력 카드 안 고르기 칩: 회색(surface-subtle) 알약, 고르면 primary-subtle + primary-strong.
 * 기본은 한 줄로 두고 넘치면 가로로 민다. `wrap` 이면 여러 줄로 감싸 모든 칩이 보이게 한다(카테고리처럼 개수가 서버에 따라 달라지는 목록).
 * 고른 값이 목록에 없으면(직접 입력한 정원) 아무 칩도 칠하지 않는다.
 */
export function ChoiceChips<T extends string>({
  items,
  active,
  onChange,
  style,
  testIDPrefix,
  wrap = false,
}: {
  items: readonly { key: T; label: string }[];
  active: string;
  onChange: (key: T) => void;
  style?: StyleProp<ViewStyle>;
  testIDPrefix: string;
  wrap?: boolean;
}) {
  const chips = items.map((item) => {
    const selected = item.key === active;
    return (
      <MotionPressable
        key={item.key}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        hitSlop={CHIP_HIT_SLOP}
        onPress={() => {
          if (!selected) onChange(item.key);
        }}
        style={[styles.chip, selected ? styles.chipOn : null]}
        testID={`${testIDPrefix}-${item.key}`}
      >
        <Text style={[styles.chipText, selected ? styles.chipTextOn : null]}>
          {item.label}
        </Text>
      </MotionPressable>
    );
  });
  if (wrap) {
    return (
      <View style={[styles.chipWrap, style]} testID={`${testIDPrefix}-wrap`}>
        {chips}
      </View>
    );
  }
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.chipScroll, style]}
      contentContainerStyle={styles.chipRow}
      testID={`${testIDPrefix}-scroll`}
    >
      {chips}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // 카드 안쪽 16 을 넘어 카드 가장자리까지 밀리게 좌우로 넓힌다.
  chipScroll: {
    flexGrow: 0,
    marginHorizontal: -theme.spacing[4],
  },
  chipRow: {
    gap: theme.spacing[2],
    paddingHorizontal: theme.spacing[4],
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing[2],
  },
  chip: {
    height: theme.size.chipHeight,
    justifyContent: "center",
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: theme.colors.surfaceSubtle,
    paddingHorizontal: theme.spacing[4],
  },
  chipOn: {
    backgroundColor: theme.colors.primarySubtle,
  },
  chipText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
    fontWeight: theme.fontWeight.semibold,
  },
  chipTextOn: {
    color: theme.colors.primaryStrong,
  },
});
