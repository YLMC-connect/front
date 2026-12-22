import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import { AppIcon } from "./app-icon";
import { AppText } from "./app-text";
import { MotionPressable } from "./motion";
import { Skeleton } from "./skeleton";

/** 노약자가 누르기 쉬운 큰 칸(본문 17 한 줄 + 위아래 여백). */
const TILE_HEIGHT = 56;

/**
 * 글쓰기 화면의 카테고리 고르기: 두 줄로 놓은 큰 칸. 소모임·나눔·기도가 함께 쓴다.
 * 고른 칸은 파랑 꽉 참 + 흰 글자 + 체크로 구분한다. 처음에는 아무것도 골라 두지 않는다
 * (읽지 않고 넘겨 엉뚱한 카테고리로 올라가지 않게).
 */
export function CategoryTiles({
  items,
  active,
  onChange,
  testIDPrefix,
}: {
  items: readonly { key: string; label: string }[];
  /** 고른 칸. 아직 없으면 빈 글자나 undefined. */
  active?: string;
  onChange: (key: string) => void;
  testIDPrefix: string;
}) {
  return (
    <View
      accessibilityRole="radiogroup"
      style={styles.grid}
      testID={`${testIDPrefix}-tiles`}
    >
      {items.map((item) => {
        const selected = item.key === active;
        return (
          <MotionPressable
            key={item.key}
            accessibilityRole="radio"
            accessibilityState={{ selected, checked: selected }}
            onPress={() => {
              if (!selected) onChange(item.key);
            }}
            style={[styles.tile, selected ? styles.tileOn : null]}
            testID={`${testIDPrefix}-${item.key}`}
          >
            {selected ? (
              <AppIcon name="check" size={20} color={theme.colors.onPrimary} />
            ) : null}
            <AppText
              variant="body"
              weight="semibold"
              tone={selected ? "inverse" : "primary"}
              style={styles.label}
            >
              {item.label}
            </AppText>
          </MotionPressable>
        );
      })}
    </View>
  );
}

/** 카테고리를 받는 동안 같은 크기의 자리. */
export function CategoryTilesSkeleton({ testID }: { testID?: string }) {
  return (
    <View style={styles.grid} testID={testID}>
      {[0, 1, 2, 3].map((index) => (
        <Skeleton
          key={index}
          width="48%"
          height={TILE_HEIGHT}
          radius={theme.radius.md}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: theme.spacing[3],
  },
  tile: {
    width: "48%",
    minHeight: TILE_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing[2],
    paddingHorizontal: theme.spacing[3],
    paddingVertical: theme.spacing[2],
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  tileOn: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary,
  },
  label: {
    flexShrink: 1,
    textAlign: "center",
  },
});
