import { StyleSheet } from "react-native";
import { theme } from "../../constants/theme";
import { FAB_BOTTOM } from "../ui/buttons";

export const styles = StyleSheet.create({
  segmented: {
    flexShrink: 0,
    height: 40,
    marginHorizontal: theme.layout.screenX,
    marginTop: theme.spacing[1],
    marginBottom: theme.spacing[3],
  },
  // 탭바에 가리지 않게 아래를 비운다
  // 떠 있는 버튼(FAB)에 마지막 줄이 가리지 않게 버튼 높이만큼 더 띄운다
  body: {
    paddingBottom: FAB_BOTTOM + theme.size.fabHeight + theme.spacing[6],
  },
  contentFill: {
    flex: 1,
  },
  overviewState: {
    paddingVertical: theme.spacing[2],
  },
  section: {
    marginTop: theme.spacing[2],
  },
  sectionTitle: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[3],
    paddingBottom: theme.spacing[3],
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
  roomCardMain: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
  },
  focusProgress: {
    marginTop: theme.spacing[4],
  },
  cardAction: {
    marginTop: theme.spacing[4],
  },
  bottomActions: {
    flexDirection: "row",
    gap: theme.spacing[3],
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[6],
  },
  bottomAction: {
    flex: 1,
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
  requestTitle: {
    marginTop: 8,
  },
  focusActions: {
    marginTop: theme.spacing[4],
    gap: theme.spacing[1],
  },
  fabBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.colors.sheetOverlay,
    zIndex: theme.zIndex.sheet - 1,
  },
  fabContainer: {
    position: "absolute",
    right: theme.layout.screenX,
    bottom: FAB_BOTTOM,
    zIndex: theme.zIndex.sheet,
    alignItems: "flex-end",
  },
  fabButton: {
    position: "relative",
    right: 0,
    bottom: 0,
  },
  fabMenu: {
    marginBottom: theme.spacing[3],
    gap: theme.spacing[2],
    alignItems: "flex-end",
  },
  fabMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[3],
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
    ...theme.shadow.sm,
  },
  fabMenuItemText: {
    color: theme.colors.primaryStrong,
    fontWeight: theme.fontWeight.bold,
  },
});
