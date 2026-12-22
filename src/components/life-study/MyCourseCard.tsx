import type { StyleProp, ViewStyle } from "react-native";
import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import { AppText, Badge, BarFooter, Card, CardTitleRow, ThinBar } from "../ui";
import { CohortTitle, MetaLine } from "./LifeStudyCardParts";
import {
  joinParts,
  nextClassInfo,
  type MyLifeStudyRow,
  type MyLifeStudySection,
} from "./lifeStudyFormat";

/**
 * 내 수강 카드. 상태마다 맨 위 배지가 다르다.
 * - 수강 중: "다음 수업 12.12 (토)" 배지 + D-day → "N기 이름" → 진도 막대 → "4 / 12주차" · "출석 3 / 4회"
 * - 신청 중: "신청 중" 배지 → "N기 이름" → 개강일 → 안내 문구
 * - 수료: "수료" 배지 → "N기 이름" → 수료일 · 출석
 */
export function MyCourseCard({
  row,
  section,
  onPress,
  style,
  testID,
}: {
  row: MyLifeStudyRow;
  section: MyLifeStudySection["key"];
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const next = section === "ongoing" ? nextClassInfo(row.nextClass) : undefined;
  return (
    <Card
      chevron={false}
      onPress={onPress}
      style={[styles.card, style]}
      testID={testID}
    >
      <View style={styles.top}>
        {section === "ongoing" ? (
          <Badge tone="info">{next?.label ?? "수강 중"}</Badge>
        ) : section === "applications" ? (
          <Badge tone="neutral">신청 중</Badge>
        ) : (
          <Badge tone="success">수료</Badge>
        )}
        {next?.dday ? (
          <AppText variant="caption" tone="muted">
            {next.dday}
          </AppText>
        ) : null}
      </View>
      <CardTitleRow chevron={Boolean(onPress)} style={styles.title}>
        <CohortTitle cohort={row.cohort} title={row.name} />
      </CardTitleRow>
      {section === "ongoing" ? (
        <View style={styles.bar}>
          {row.progress != null ? (
            <ThinBar
              value={row.progress}
              label={row.week ?? "진도"}
              testID={testID ? `${testID}-progress` : undefined}
            />
          ) : null}
          <BarFooter
            left={
              row.week
                ? row.week.replace(/(\d+)\s*\/\s*(\d+)/, "$1 / $2")
                : row.period
            }
            right={row.attendance}
            rightTone="muted"
          />
        </View>
      ) : null}
      {section === "applications" && row.start ? (
        <MetaLine icon="calendar" text={row.start} />
      ) : null}
      {section === "completed" ? (
        <MetaLine
          icon="check-circle"
          success
          text={
            joinParts([
              row.completedAt ? `${row.completedAt} 수료` : undefined,
              row.attendance,
            ]) || "수료했어요"
          }
        />
      ) : null}
      {row.note ? (
        <AppText variant="caption" tone="muted" style={styles.note}>
          {row.note}
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 2,
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing[2],
  },
  title: {
    marginTop: theme.spacing[2],
  },
  bar: {
    marginTop: theme.spacing[3],
  },
  note: {
    marginTop: theme.spacing[2],
  },
});
