import { StyleSheet } from "react-native";
import { FLOATING_BOTTOM_BAR_INSET } from "@/components/ui";
import { theme } from "@/constants/theme";

export const styles = StyleSheet.create({
  root: { flex: 1 },
  pendingBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    minHeight: theme.layout.touchTarget,
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[3],
    marginHorizontal: theme.layout.screenX,
    marginTop: theme.spacing[4],
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.warningSubtle,
  },
  pendingBannerText: {
    flex: 1,
    color: theme.colors.warningText,
  },
  loading: {
    flex: 1,
  },
  loadingBody: {
    padding: theme.layout.screenX,
    gap: theme.layout.listGap,
  },
  body: {
    paddingBottom: theme.spacing[6],
  },
  bodyWithBottomBar: {
    paddingBottom: FLOATING_BOTTOM_BAR_INSET,
  },
  membershipHint: {
    marginBottom: theme.spacing[2],
    textAlign: "center",
  },
  membershipError: {
    marginBottom: theme.spacing[2],
    textAlign: "center",
  },
  sheet: {
    flexGrow: 1,
    paddingTop: theme.spacing[2],
    paddingBottom: theme.spacing[4],
  },
  header: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[4],
    paddingBottom: theme.spacing[4],
  },
  chips: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    marginBottom: theme.spacing[3],
  },
  description: {
    marginHorizontal: theme.layout.screenX,
    marginBottom: theme.spacing[4],
  },
  noticeCard: {
    marginHorizontal: theme.layout.screenX,
    marginBottom: theme.spacing[4],
  },
  noticeTitle: {
    marginTop: theme.spacing[1],
  },
  // 정보 줄을 보기 카드 하나에 담는다. 줄마다 위아래 12 라 카드 안쪽 위아래는 줄인다.
  infoCard: {
    marginHorizontal: theme.layout.screenX,
    paddingVertical: theme.spacing[1],
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    paddingVertical: theme.spacing[3],
    borderTopWidth: 1,
    borderTopColor: theme.colors.surfaceSubtle,
  },
  infoRowFirst: {
    borderTopWidth: 0,
  },
  infoValueWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
  },
  sectionTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[6],
    paddingBottom: theme.spacing[3],
  },
  sectionTitle: {
    flex: 1,
  },
  /** 글자 버튼 누름 영역(44)이 섹션 머리 높이를 늘리지 않고, › 가 화면 여백에 맞게. */
  viewAll: {
    marginVertical: -theme.spacing[2],
    marginRight: -theme.spacing[2],
  },
  applicantRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
    paddingHorizontal: theme.layout.screenX,
    paddingVertical: theme.spacing[2],
  },
  applicantEmpty: {
    paddingHorizontal: theme.layout.screenX,
  },
  memberRail: {
    flexDirection: "row",
    gap: theme.spacing[3],
    paddingHorizontal: theme.layout.screenX,
  },
  memberItem: {
    width: 56,
    alignItems: "center",
    gap: theme.spacing[2],
  },
  memberName: {
    maxWidth: 56,
    textAlign: "center",
  },
  moreAvatar: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surfaceSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
});
