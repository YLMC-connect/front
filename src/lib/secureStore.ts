import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const ACCESS_TOKEN_KEY = "ylmc.access_token";
const REFRESH_TOKEN_KEY = "ylmc.refresh_token";

function getWebStorage() {
  return typeof globalThis.sessionStorage === "undefined"
    ? null
    : globalThis.sessionStorage;
}

async function getItem(key: string) {
  if (Platform.OS === "web") return getWebStorage()?.getItem(key) ?? null;
  return SecureStore.getItemAsync(key);
}

async function setItem(key: string, value: string) {
  if (Platform.OS === "web") {
    getWebStorage()?.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function deleteItem(key: string) {
  if (Platform.OS === "web") {
    getWebStorage()?.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

const INSTALLED_KEY = "ylmc.installed";

/**
 * 아이폰은 앱을 지워도 토큰 저장소(키체인)가 남아, 다시 깔면 예전 로그인이 되살아난다.
 * 앱 저장소가 완전히 비었으면 새로 깐 것으로 보고 남은 토큰을 지운다. 설치 표시가 없어도 다른 저장 값이
 * 있으면 이 기능이 생기기 전부터 쓰던 사용자이니 로그인을 지키고 표시만 남긴다.
 */
async function clearTokensLeftByOldInstall() {
  if (Platform.OS !== "ios") return;
  const keys = await AsyncStorage.getAllKeys();
  if (keys.includes(INSTALLED_KEY)) return;
  if (keys.length === 0) {
    await deleteItem(ACCESS_TOKEN_KEY);
    await deleteItem(REFRESH_TOKEN_KEY);
  }
  await AsyncStorage.setItem(INSTALLED_KEY, "1");
}

// 다른 저장 값이 쓰이거나 지워지기 전에 봐야 하므로 앱을 켤 때 바로 시작한다.
// 확인하지 못하면 로그인을 지우지 않고 넘어간다.
const installChecked = clearTokensLeftByOldInstall().catch(() => undefined);

export const secureTokenStore = {
  async getAccessToken() {
    await installChecked;
    return getItem(ACCESS_TOKEN_KEY);
  },
  async getRefreshToken() {
    await installChecked;
    return getItem(REFRESH_TOKEN_KEY);
  },
  async getTokens() {
    await installChecked;
    const [accessToken, refreshToken] = await Promise.all([
      getItem(ACCESS_TOKEN_KEY),
      getItem(REFRESH_TOKEN_KEY),
    ]);
    return { accessToken, refreshToken };
  },
  async setTokens(accessToken: string, refreshToken: string) {
    await installChecked;
    // 갱신 토큰을 먼저 쓴다. 둘 사이에 앱이 꺼져도 새 갱신 토큰은 남아 다음 실행에 다시 발급받을 수 있다.
    // (반대 순서면 서버가 이미 폐기한 옛 갱신 토큰만 남아 로그인이 풀린다.)
    await setItem(REFRESH_TOKEN_KEY, refreshToken);
    await setItem(ACCESS_TOKEN_KEY, accessToken);
  },
  async clear() {
    const results = await Promise.allSettled([
      deleteItem(ACCESS_TOKEN_KEY),
      deleteItem(REFRESH_TOKEN_KEY),
    ]);
    const failed = results.find(
      (result): result is PromiseRejectedResult => result.status === "rejected",
    );
    if (failed) throw failed.reason;
  },
};
