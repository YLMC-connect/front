import type { FontSource } from "expo-font";
import { appFont } from "./fonts";

/** 웹은 글꼴을 미리 넣을 수 없어 켤 때 파일을 읽는다. */
export const appFontAssets: Record<string, FontSource> = {
  [appFont.regular]: require("../../assets/fonts/Pretendard-Regular.otf"),
  [appFont.medium]: require("../../assets/fonts/Pretendard-Medium.otf"),
  [appFont.semibold]: require("../../assets/fonts/Pretendard-SemiBold.otf"),
  [appFont.bold]: require("../../assets/fonts/Pretendard-Bold.otf"),
};
