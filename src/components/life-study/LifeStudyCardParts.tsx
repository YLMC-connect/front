import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import { AppText } from "../ui";

/** 카드 제목: "1기 생명의 삶". 기수는 강조색으로 앞에 둔다. 기수가 없으면 과정명만. */
export function CohortTitle({
  cohort,
  title,
  muted,
}: {
  cohort?: string;
  title: string;
  muted?: boolean;
}) {
  return (
    <AppText
      variant="body"
      weight="semibold"
      tone={muted ? "muted" : "primary"}
      numberOfLines={2}
    >
      {cohort ? (
        <AppText variant="body" weight="bold" tone={muted ? "muted" : "brand"}>
          {`${cohort} `}
        </AppText>
      ) : null}
      {title}
    </AppText>
  );
}

export type StatBox = {
  key: string;
  /** 굵은 줄 */
  value: string;
  /** 아래 작은 줄 */
  sub?: string;
};

/** 카드 안 두 칸: 칸마다 굵은 줄 하나와 작은 줄 하나. 빈 칸은 뺀다. */
export function StatBoxes({
  items,
  testID,
}: {
  items: (StatBox | undefined)[];
  testID?: string;
}) {
  const boxes = items.filter((item): item is StatBox => Boolean(item?.value));
  if (boxes.length === 0) return null;
  return (
    <View style={styles.row} testID={testID}>
      {boxes.map((box) => (
        <View
          key={box.key}
          style={styles.box}
          testID={testID ? `${testID}-${box.key}` : undefined}
        >
          <AppText variant="body" weight="bold" numberOfLines={1}>
            {box.value}
          </AppText>
          {box.sub ? (
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {box.sub}
            </AppText>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: theme.spacing[2],
    marginTop: theme.spacing[3],
  },
  box: {
    flex: 1,
    gap: 2,
    paddingHorizontal: theme.spacing[3],
    paddingVertical: theme.spacing[2],
    borderRadius: theme.radius.sm,
    // 바탕을 채우지 않고 테두리로 나눈다. 카드와 같은 흰 바탕이면 평소엔 칸이 안 보이고,
    // 카드를 누를 때만 칸이 흰색으로 드러나 거꾸로 보인다.
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: theme.colors.border,
  },
});
