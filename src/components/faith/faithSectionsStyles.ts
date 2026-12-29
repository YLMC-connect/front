import { StyleSheet } from "react-native";
import { theme } from "../../constants/theme";

/** 기도 화면엔 탭 막대가 없어 떠 있는 버튼을 바닥(안전 영역) 바로 위에 둔다. */
export const PRAYER_FAB_BOTTOM = theme.spacing[4];
/** 떠 있는 버튼에 마지막 줄이 가리지 않게 비우는 높이. 안전 영역은 화면에서 더한다. */
export const PRAYER_BODY_BOTTOM =
  PRAYER_FAB_BOTTOM + theme.size.fabHeight + theme.spacing[6];

export const styles = StyleSheet.create({
  segmented: {
    flexShrink: 0,
    height: 40,
    marginHorizontal: theme.layout.screenX,
    marginTop: theme.spacing[1],
    marginBottom: theme.spacing[3],
  },
  body: {
    paddingBottom: PRAYER_BODY_BOTTOM,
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
  applyPick: {
    paddingHorizontal: theme.layout.screenX,
    paddingBottom: theme.spacing[2],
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
    alignItems: "flex-end",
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
    bottom: PRAYER_FAB_BOTTOM,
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
