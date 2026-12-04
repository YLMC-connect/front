import { StyleSheet } from "react-native";
import { theme } from "../../../constants/theme";

export const styles = StyleSheet.create({
  root: { flex: 1 },
  loading: {
    flex: 1,
  },
  loadingBody: {
    padding: theme.layout.screenX,
    gap: theme.layout.listGap,
  },
  centeredError: {
    flex: 1,
    justifyContent: "center",
  },
  content: { paddingBottom: 152 },
  hero: {
    position: "relative",
    backgroundColor: theme.colors.surfaceSubtle,
  },
  heroThumb: {
    width: "100%",
    height: "100%",
    borderRadius: 0,
  },
  heroScrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  stickyHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: theme.size.topbarHeight,
    zIndex: 10,
    paddingHorizontal: theme.layout.screenX,
    flexDirection: "row",
    alignItems: "center",
  },
  // 사진을 지나면 서서히 깔리는 상단바 배경(상태 바 자리까지 덮는다)
  stickyHeaderBar: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.colors.bg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
  },
  // 글쓴이 관리(더보기). 뒤로 버튼과 같은 누름 크기로 오른쪽 끝에 둔다.
  manageButton: {
    minWidth: 68,
    minHeight: theme.layout.touchTarget,
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  // 공통 상단바(TopBar)의 뒤로 버튼과 같은 크기·위치.
  backButton: {
    minWidth: 68,
    minHeight: theme.layout.touchTarget,
    marginRight: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 2,
  },
  // 흰 글자가 밝은 사진에 묻히지 않게 버튼 뒤에 반투명 어두운 알약을 깐다. 스크롤해도 그대로 둔다.
  // 알약 여백만큼 바깥으로 당겨, 아이콘·글자는 공통 상단바 버튼과 같은 자리·크기(높이 44)에 둔다.
  // 알약 바탕은 MarketHeaderChipContent 가 스크롤에 맞춰 그린다
  headerChip: {
    paddingHorizontal: theme.spacing["3"],
    borderRadius: theme.radius.full,
  },
  backChip: {
    marginLeft: -theme.spacing["3"],
  },
  manageChip: {
    marginRight: -theme.spacing["3"],
  },
  doneOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(25,31,40,0.45)",
  },
  doneHeroText: {
    position: "absolute",
    alignSelf: "center",
    top: "45%",
  },
  photoCounter: {
    position: "absolute",
    right: theme.spacing[3],
    bottom: theme.spacing[3],
    paddingHorizontal: theme.spacing[3],
    paddingVertical: theme.spacing[1],
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.photoBadge,
  },
  centerBadge: {
    position: "absolute",
    alignSelf: "center",
    top: "45%",
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.warningSubtle,
    paddingHorizontal: theme.spacing[6],
    paddingVertical: theme.spacing[3],
    ...theme.shadow.md,
  },
  centerBadgeText: {
    color: theme.colors.warningText,
  },
  banner: {
    marginTop: theme.spacing[4],
    marginHorizontal: theme.spacing[4],
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceSubtle,
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[3],
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
  },
  bannerWarn: {
    backgroundColor: theme.colors.warningSubtle,
  },
  bannerIcon: {
    width: 28,
    height: 28,
    borderRadius: theme.radius.xs,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.text,
  },
  bannerIconWarn: {
    backgroundColor: theme.colors.warningIcon,
  },
  bannerTextWrap: { flex: 1 },
  bannerTitleWarn: {
    color: theme.colors.warningText,
  },
  bannerText: {
    marginTop: 2,
  },
  bannerTextWarn: {
    color: theme.colors.warningText,
  },
  // 나눔완료는 일부러 덜 보이게 흐린다(디자인 시스템 opacity-soft).
  doneContent: {
    opacity: theme.opacity.soft,
  },
  // 글쓴이 한 줄. 아래 얇은 선으로 본문과 나눈다
  authorRow: {
    marginHorizontal: theme.layout.screenX,
    paddingVertical: theme.spacing[4],
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  authorText: { flex: 1 },
  meta: {
    marginTop: theme.spacing[1],
  },
  article: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[5],
    paddingBottom: theme.spacing[6],
  },
  // 긴 글도 읽기 편하게 줄 간격을 조금 넓힌다
  body: {
    marginTop: theme.spacing[4],
    lineHeight: 28,
  },
  comments: {
    marginHorizontal: theme.layout.screenX,
    marginTop: theme.spacing[4],
    paddingTop: theme.spacing[3],
    paddingBottom: theme.spacing[3],
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  // 수령 장소 줄 아래 선은 댓글 구분선이 대신한다
  placeBeforeComments: {
    borderBottomWidth: 0,
  },
  commentsAfterPlace: {
    marginTop: 0,
  },
  commentCount: {
    paddingTop: theme.spacing[2],
    paddingBottom: theme.spacing[1],
  },
  commentRow: {
    flexDirection: "row",
    gap: theme.spacing[3],
    paddingTop: theme.spacing[4],
  },
  commentBody: { flex: 1 },
  commentHead: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: theme.spacing[2],
  },
  authorTag: {
    paddingHorizontal: theme.spacing[2],
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primarySubtle,
  },
  commentText: {
    marginTop: 2,
  },
  deletedComment: {
    fontStyle: "italic",
  },
  commentActions: {
    marginTop: theme.spacing[1],
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
  },
  commentActionPressed: { opacity: theme.opacity.disabled },
  composer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  composerInner: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: 24,
    paddingBottom: 24,
  },
  composerField: {
    height: 52,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.borderButton,
    backgroundColor: theme.colors.surface,
    paddingLeft: 18,
    paddingRight: 6,
    paddingVertical: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cancelEdit: {
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  commentError: {
    position: "absolute",
    right: 18,
    bottom: 82,
  },
  commentInput: {
    flex: 1,
    minHeight: 38,
    paddingVertical: 6,
    color: theme.colors.text,
    fontSize: theme.typography.body.fontSize,
  },

  sendButton: {
    minWidth: theme.layout.touchTarget,
    height: 40,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
  },
});
