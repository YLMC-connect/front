import { StyleSheet } from "react-native";
import { theme } from "../../../constants/theme";

/** 기도 완료한 성도 줄의 위아래 여백. 마지막 줄 아래도 이만큼만 남는다. */
const PERSON_ROW_PADDING_Y = 14;

export const styles = StyleSheet.create({
  root: { flex: 1 },
  heroSection: {
    paddingHorizontal: theme.layout.screenX,
    paddingBottom: 10,
  },
  heroCard: {
    gap: 12,
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  heroTitle: {
    flex: 1,
    minWidth: 0,
  },

  badges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  scrollContent: {
    flexGrow: 1,
  },
  stickyTabs: {
    backgroundColor: theme.colors.bg,
  },
  body: {
    flexGrow: 1,
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing["4"],
    paddingBottom: theme.spacing["6"],
  },
  bodyFill: { flexGrow: 1 },
  /** 응답 카드 한 줄. 카드 사이 12, 탭 줄과는 본문 위 여백만큼 띄운다. */
  answerRow: {
    paddingHorizontal: theme.layout.screenX,
    marginTop: 12,
  },
  answerRowFirst: { marginTop: theme.spacing["4"] },
  skeleton: {
    gap: theme.spacing["3"],
  },
  bodyWithAction: {
    paddingBottom: 96,
  },
  stack: {
    gap: 12,
  },
  stackSmall: {
    gap: 10,
  },
  section: {
    gap: 10,
  },
  categoryGroup: {
    gap: 10,
  },
  categoryHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: 4,
  },
  categoryLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.border,
  },
  prayerCard: {
    gap: 10,
  },
  prayerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  chipRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  prayerTitle: {
    flex: 1,
    minWidth: 0,
  },
  answerDivider: {
    height: 1,
    backgroundColor: theme.colors.border,
  },
  completeHint: {
    marginBottom: theme.spacing["2"],
    textAlign: "center",
  },
  statusCard: {
    gap: 12,
  },
  statusHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  statusHeadInfo: {
    flex: 1,
    gap: 2,
  },
  dayBadge: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 4,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.primarySubtle,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  timeText: {
    marginTop: 2,
  },
  stats: {
    flexDirection: "row",
    gap: 8,
  },
  stat: {
    flex: 1,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceSubtle,
    paddingVertical: 12,
    alignItems: "center",
    gap: 4,
  },
  statActive: {
    backgroundColor: theme.colors.primarySubtle,
  },
  peopleCard: {
    paddingBottom: 0,
  },
  statusListHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pendingHead: {
    marginTop: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  // 줄마다 위아래 여백을 같게 둔다. 마지막 줄 아래는 카드 아래 여백을 빼서(peopleCard) 위와 같게 보인다.
  personRow: {
    paddingVertical: PERSON_ROW_PADDING_Y,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  personName: {
    flex: 1,
  },
  personBadge: {
    alignSelf: "center",
  },
});
