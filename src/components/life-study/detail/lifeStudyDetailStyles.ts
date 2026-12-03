import { StyleSheet } from "react-native";
import { theme } from "../../../constants/theme";

export const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  body: {
    flexGrow: 1,
    paddingBottom: 160,
  },
  bodyNoBottomBar: {
    paddingBottom: theme.spacing[6],
  },
  skeleton: {
    gap: theme.spacing[3],
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[4],
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[2],
  },
  badgeRow: {
    flexDirection: "row",
    gap: theme.spacing[2],
    marginBottom: theme.spacing[3],
  },
  desc: {
    marginTop: theme.spacing[2],
  },
  infoCard: {
    marginTop: theme.spacing[4],
  },
  /** 2칸 격자: 칸마다 폭 반, 줄 사이 16. */
  infoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: theme.spacing[4],
  },
  infoCell: {
    width: "50%",
    paddingRight: theme.spacing[2],
    gap: 2,
  },
  /** 상단 바 오른쪽 "출석체크" 글자 버튼(누름 영역 44). */
  attendanceButton: {
    minHeight: theme.layout.touchTarget,
    justifyContent: "center",
    paddingHorizontal: theme.spacing[2],
  },
  notice: {
    marginTop: theme.spacing[5],
  },
  curriculumHead: {
    paddingTop: theme.spacing[6],
  },
  curriculumTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: theme.spacing[2],
  },
  push: {
    marginLeft: "auto",
  },
  lessonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
    paddingVertical: theme.spacing[3],
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surfaceSubtle,
  },
  lessonWeek: {
    width: 52,
    flexShrink: 0,
  },
  lessonToggle: {
    alignItems: "flex-start",
  },
  lessonName: {
    flex: 1,
  },
  sectionFill: {
    flex: 1,
  },
});
