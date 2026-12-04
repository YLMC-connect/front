import type { StyleProp, ViewStyle } from "react-native";
import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import { AppIcon, type AppIconName } from "../ui/app-icon";
import { AppText, Card, ProgressBar } from "../ui";
import type {
  MyLifeStudyDetailKind,
  MyLifeStudyRow,
  MyLifeStudySection,
} from "./lifeStudyFormat";

const detailIcons: Record<MyLifeStudyDetailKind, AppIconName> = {
  start: "calendar",
  next: "calendar",
  week: "menu-book",
  attendance: "check",
  done: "check-circle",
};

/** 카드 아래 아이콘 + 글자 한 줄. 수료 줄만 초록. */
export function DetailLine({
  icon,
  text,
  success,
}: {
  icon: AppIconName;
  text: string;
  success?: boolean;
}) {
  return (
    <View style={styles.detailLine}>
      <AppIcon
        name={icon}
        size={16}
        color={success ? theme.colors.successIcon : theme.colors.textMuted}
      />
      <AppText
        variant="label"
        tone={success ? "success" : "muted"}
        weight={success ? "semibold" : undefined}
        numberOfLines={1}
        style={styles.detailText}
      >
        {text}
      </AppText>
    </View>
  );
}

/**
 * 내 수강 카드: 이름 → 기수·기간 → (수강 중) 진도 막대 → 아이콘 줄 → (신청 중) 안내 문구.
 * 삶공부 탭 '내 수강' 목록과 과정 소개 화면(내가 듣는 기수일 때)이 같이 쓴다.
 */
export function MyCourseCard({
  row,
  section,
  title,
  onPress,
  style,
  testID,
}: {
  row: MyLifeStudyRow;
  section: MyLifeStudySection["key"];
  /** 이름 대신 맨 위에 둘 글(과정 소개에서는 이름이 이미 위에 있어 "내 수강" 으로). */
  title?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const completed = section === "completed";
  return (
    <Card onPress={onPress} style={[styles.card, style]} testID={testID}>
      <AppText
        variant="body"
        weight="semibold"
        tone={completed ? "muted" : "primary"}
        numberOfLines={2}
      >
        {title ?? row.name}
      </AppText>
      {row.meta ? (
        <AppText variant="label" tone="muted" numberOfLines={1}>
          {row.meta}
        </AppText>
      ) : null}
      {row.progress != null ? (
        <ProgressBar
          value={row.progress}
          label={row.progressLabel}
          style={styles.progress}
          testID={testID ? `${testID}-progress` : undefined}
        />
      ) : null}
      {row.details.length > 0 ? (
        <View style={styles.details}>
          {row.details.map((detail) => (
            <DetailLine
              key={detail.kind}
              icon={detailIcons[detail.kind]}
              text={detail.text}
              success={detail.kind === "done"}
            />
          ))}
        </View>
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
  progress: {
    marginTop: theme.spacing[3],
  },
  details: {
    gap: theme.spacing[1],
    marginTop: theme.spacing[3],
  },
  detailLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[1],
  },
  detailText: {
    flexShrink: 1,
  },
  note: {
    marginTop: theme.spacing[2],
  },
});
