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
  metaHidden: {
    position: "absolute",
    width: 1,
    height: 1,
    opacity: 0,
  },
  mineNote: {
    marginTop: theme.spacing[3],
  },
  notice: {
    marginTop: theme.spacing[3],
  },
  applyBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[4],
  },
  applyButton: {
    flex: 1,
  },
  sectionFill: {
    flex: 1,
  },
});
