import { StyleSheet } from "react-native";
import { theme } from "../../../constants/theme";

export const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
  body: {
    paddingHorizontal: theme.layout.screenX,
    paddingBottom: 130,
  },
  headerSubtitle: {
    marginTop: 6,
  },
  form: {
    marginTop: theme.spacing[5],
    gap: theme.spacing[4],
  },
  sectionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 16,
    gap: theme.spacing[4],
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingBottom: 2,
  },
  sectionBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.primarySubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    marginBottom: theme.spacing[2],
  },
  visibilityButton: {
    width: theme.layout.touchTarget,
    height: theme.layout.touchTarget,
    marginRight: -8,
    alignItems: "center",
    justifyContent: "center",
  },
  passwordRulesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
    marginTop: 8,
    paddingHorizontal: 2,
  },
  ruleItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  hiddenTrigger: {
    position: "absolute",
    width: 0,
    height: 0,
    opacity: 0,
  },
  errorRow: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  inlineError: {
    flex: 1,
  },
  successRow: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  successHint: {
    flex: 1,
  },
  termsCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
    gap: 10,
  },
  /** 전체 동의 강조 카드: 체크 줄이 카드 전체를 덮도록 안쪽 여백은 줄 쪽에 둔다. */
  termsAllCard: {
    padding: 0,
  },
  termsAllRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
    minHeight: 56,
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[3],
  },
  termsGroupTitle: {
    marginTop: theme.spacing[1],
  },
  termsList: {
    gap: theme.spacing[1],
  },
  termsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing[2],
  },
  termsCheckWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
    flex: 1,
    minHeight: theme.layout.touchTarget,
    paddingHorizontal: theme.spacing[1],
  },
  termsItemText: {
    flexShrink: 1,
  },
  /** 위쪽 가입 진행 막대 */
  progress: {
    paddingHorizontal: theme.layout.screenX,
    paddingBottom: theme.spacing[2],
  },
});
