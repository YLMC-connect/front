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

export const secureTokenStore = {
  async getAccessToken() {
    return getItem(ACCESS_TOKEN_KEY);
  },
  async getRefreshToken() {
    return getItem(REFRESH_TOKEN_KEY);
  },
  async getTokens() {
    const [accessToken, refreshToken] = await Promise.all([
      getItem(ACCESS_TOKEN_KEY),
      getItem(REFRESH_TOKEN_KEY),
    ]);
    return { accessToken, refreshToken };
  },
  async setTokens(accessToken: string, refreshToken: string) {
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
