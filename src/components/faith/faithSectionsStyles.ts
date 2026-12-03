import { StyleSheet } from "react-native";
import { theme } from "../../constants/theme";
import { FAB_BOTTOM } from "../ui/buttons";

export const styles = StyleSheet.create({
  segmented: {
    marginHorizontal: theme.layout.screenX,
    marginBottom: 10,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.border,
    padding: 4,
    flexDirection: "row",
  },
  segment: {
    flex: 1,
    minHeight: 38,
    borderRadius: theme.radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentOn: {
    backgroundColor: theme.colors.surface,
    ...theme.shadow.sm,
  },
  segmentText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
    fontWeight: theme.fontWeight.semibold,
  },
  segmentTextOn: {
    color: theme.colors.text,
    fontWeight: theme.fontWeight.bold,
  },
  body: {
    paddingBottom: 24,
  },
  bodyWithFab: { paddingBottom: 164 },
  bodyWithTab: { paddingBottom: 116 },
  bodyWhenLastEmpty: { paddingBottom: 116 },
  contentFill: {
    flex: 1,
  },
  todayCard: {
    marginHorizontal: theme.layout.screenX,
    marginTop: theme.spacing[2],
    marginBottom: theme.spacing[3],
  },
  todayTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: theme.spacing[3],
  },
  todayTitle: { marginTop: theme.spacing[1] },
  todayProgress: { marginTop: theme.spacing[4] },
  todayMeta: { marginTop: theme.spacing[2] },
  overviewState: {
    paddingVertical: theme.spacing[2],
  },
  section: {
    marginTop: theme.spacing[2],
  },
  lastSectionEmpty: {
    flex: 1,
  },
  sectionTitle: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[5],
    paddingBottom: theme.spacing[3],
  },
  sourceCaption: {
    paddingHorizontal: theme.layout.screenX,
    marginTop: -theme.spacing[2],
    marginBottom: theme.spacing[2],
  },
  sectionHeader: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[5],
    paddingBottom: theme.spacing[3],
  },
  stack: {
    paddingHorizontal: theme.layout.screenX,
    gap: theme.spacing[3],
  },
  stackEmpty: {
    flex: 1,
    justifyContent: "center",
  },
  inlineEmpty: {
    paddingTop: 28,
    paddingBottom: 32,
  },
  roomCard: {
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    padding: theme.spacing[4],
    gap: 12,
    ...theme.shadow.sm,
  },
  roomProgress: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  roomCardMain: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  roomAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    flexShrink: 0,
    backgroundColor: theme.colors.primarySubtle,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: theme.radius.full,
  },
  roomActionText: {
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
    fontWeight: theme.fontWeight.semibold,
  },
  dayBadge: {
    minWidth: 48,
    minHeight: 48,
    paddingVertical: 2,
    paddingHorizontal: 4,
    borderRadius: 14,
    backgroundColor: theme.colors.primarySubtle,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  dayText: {
    color: theme.colors.primaryStrong,
    fontSize: theme.typography.body.fontSize,
    lineHeight: theme.typography.body.lineHeight,
    fontWeight: theme.fontWeight.bold,
  },
  timeText: {
    marginTop: 2,
    color: theme.colors.primaryStrong,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
    fontWeight: theme.fontWeight.bold,
  },
  cardText: {
    flex: 1,
    minWidth: 0,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  mutedText: {
    marginTop: 5,
  },
  requestCard: {
    minHeight: 88,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  requestTitle: {
    marginTop: 8,
  },
  fabBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.2)",
    zIndex: 19,
  },
  fabContainer: {
    position: "absolute",
    right: theme.layout.screenX,
    bottom: FAB_BOTTOM,
    zIndex: 20,
    alignItems: "flex-end",
  },
  fabButton: {
    position: "relative",
    right: 0,
    bottom: 0,
  },
  fabMenu: {
    marginBottom: 10,
    gap: 8,
    alignItems: "flex-end",
  },
  fabMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
    ...theme.shadow.sm,
  },
  fabMenuItemText: {
    color: theme.colors.primaryStrong,
    fontWeight: theme.fontWeight.bold,
  },
  pathCard: {
    marginHorizontal: theme.layout.screenX,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    padding: 16,
  },
  pathTop: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 10,
  },
  pathTitle: {
    marginTop: 5,
  },
  pathProgress: {
    marginTop: 12,
  },
  pathGrid: {
    marginTop: 14,
    flexDirection: "row",
    gap: 10,
  },
  pathMetric: {
    flex: 1,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceSubtle,
    padding: 11,
  },
  metricLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
  },
  metricValue: {
    marginTop: 3,
    color: theme.colors.text,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
    fontWeight: theme.fontWeight.bold,
  },
  courseCard: {
    position: "relative",
    overflow: "hidden",
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    padding: theme.spacing[4],
    ...theme.shadow.sm,
  },
  courseTitle: {
    marginTop: 8,
  },
  courseSummary: {
    marginTop: 5,
  },
  courseGrid: {
    marginTop: 12,
    flexDirection: "row",
    gap: 8,
  },
  courseMetric: {
    flex: 1,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceSubtle,
    padding: 10,
  },
  targetText: {
    marginTop: 7,
    color: theme.colors.primaryStrong,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
    fontWeight: theme.fontWeight.bold,
  },
  openCourseActionRow: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 2,
  },
  openCourseActionText: {
    fontWeight: theme.fontWeight.bold,
  },
  courseCardFooter: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  courseFooterHint: {
    flex: 1,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
    color: theme.colors.textMuted,
  },
});
