import type { FontSource } from "expo-font";

/**
 * 앱을 켤 때 읽을 글꼴 파일. iOS·Android 는 빌드할 때 글꼴을 앱에 넣으므로
 * (app.config.ts 의 expo-font) 읽을 것이 없다. 웹은 fontAssets.web.ts 를 쓴다.
 */
export const appFontAssets: Record<string, FontSource> = {};
