import type { ReactNode } from "react";
import { View } from "react-native";
import { AppText } from "../../ui/app-text";
import { styles } from "./lifeStudyDetailStyles";

/** 2칸 요약 카드의 한 칸: 라벨(15 muted) 위 · 값(17/600) 아래. */
export function InfoCell({
  label,
  value,
  testID,
}: {
  label: string;
  value: ReactNode;
  testID?: string;
}) {
  return (
    <View style={styles.infoCell} testID={testID}>
      <AppText variant="label" tone="muted">
        {label}
      </AppText>
      {typeof value === "string" ? (
        <AppText variant="body" weight="semibold">
          {value}
        </AppText>
      ) : (
        value
      )}
    </View>
  );
}
