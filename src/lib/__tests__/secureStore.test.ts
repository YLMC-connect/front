import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { secureTokenStore } from "../secureStore";

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

/** 앱을 새로 켠 것처럼 모듈을 다시 읽고, 저장된 이름을 keys 로 둔다. */
async function launchWithStoredKeys(keys: string[] | Error) {
  let store!: typeof secureTokenStore;
  let storage!: { getAllKeys: jest.Mock; setItem: jest.Mock };
  let native!: { deleteItemAsync: jest.Mock };
  /* eslint-disable @typescript-eslint/no-require-imports -- isolateModules 는 require 로 새 모듈을 받는다 */
  jest.isolateModules(() => {
    storage = require("@react-native-async-storage/async-storage");
    native = require("expo-secure-store");
    storage.setItem.mockClear();
    native.deleteItemAsync.mockClear();
    storage.getAllKeys.mockImplementationOnce(async () => {
      if (keys instanceof Error) throw keys;
      return keys;
    });
    store = require("../secureStore").secureTokenStore;
  });
  /* eslint-enable @typescript-eslint/no-require-imports */
  await store.getTokens();
  return {
    deleted: native.deleteItemAsync.mock.calls.map(([key]) => key),
    setItem: storage.setItem,
  };
}

describe("아이폰에서 지웠다 다시 깔았을 때", () => {
  it("저장된 것이 없으면 남아 있던 로그인을 지운다", async () => {
    const { deleted, setItem } = await launchWithStoredKeys([]);
    expect(deleted).toEqual(["ylmc.access_token", "ylmc.refresh_token"]);
    expect(setItem).toHaveBeenCalledWith("ylmc.installed", "1");
  });

  it("업데이트한 기존 사용자의 로그인은 지킨다", async () => {
    const { deleted, setItem } = await launchWithStoredKeys(["ylmc-font-size"]);
    expect(deleted).toEqual([]);
    expect(setItem).toHaveBeenCalledWith("ylmc.installed", "1");
  });

  it("설치 표시가 있거나 확인하지 못하면 아무것도 지우지 않는다", async () => {
    expect((await launchWithStoredKeys(["ylmc.installed"])).deleted).toEqual(
      [],
    );
    expect((await launchWithStoredKeys(new Error("x"))).deleted).toEqual([]);
  });
});

describe("secureTokenStore", () => {
  const nativeOS = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    Object.defineProperty(Platform, "OS", {
      configurable: true,
      value: nativeOS,
    });
  });

  it("reads both access and refresh tokens", async () => {
    jest
      .mocked(SecureStore.getItemAsync)
      .mockResolvedValueOnce("access-token")
      .mockResolvedValueOnce("refresh-token");

    await expect(secureTokenStore.getTokens()).resolves.toEqual({
      accessToken: "access-token",
      refreshToken: "refresh-token",
    });
  });

  it("stores the refresh token first, then the access token", async () => {
    await secureTokenStore.setTokens("access-token", "refresh-token");

    expect(SecureStore.setItemAsync).toHaveBeenNthCalledWith(
      1,
      "ylmc.refresh_token",
      "refresh-token",
    );
    expect(SecureStore.setItemAsync).toHaveBeenNthCalledWith(
      2,
      "ylmc.access_token",
      "access-token",
    );
  });

  it("clears both tokens", async () => {
    await secureTokenStore.clear();

    expect(SecureStore.deleteItemAsync).toHaveBeenNthCalledWith(
      1,
      "ylmc.access_token",
    );
    expect(SecureStore.deleteItemAsync).toHaveBeenNthCalledWith(
      2,
      "ylmc.refresh_token",
    );
  });

  it("attempts to delete both tokens when one deletion fails", async () => {
    const error = new Error("keystore delete failed");
    jest
      .mocked(SecureStore.deleteItemAsync)
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce(undefined);

    await expect(secureTokenStore.clear()).rejects.toBe(error);

    expect(SecureStore.deleteItemAsync).toHaveBeenCalledTimes(2);
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(
      "ylmc.access_token",
    );
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(
      "ylmc.refresh_token",
    );
  });

  it("uses session storage on web without calling the native module", async () => {
    const values = new Map<string, string>();
    Object.defineProperty(Platform, "OS", {
      configurable: true,
      value: "web",
    });
    Object.defineProperty(globalThis, "sessionStorage", {
      configurable: true,
      value: {
        getItem: jest.fn((key: string) => values.get(key) ?? null),
        setItem: jest.fn((key: string, value: string) =>
          values.set(key, value),
        ),
        removeItem: jest.fn((key: string) => values.delete(key)),
      },
    });

    await secureTokenStore.setTokens("web-access", "web-refresh");
    await expect(secureTokenStore.getTokens()).resolves.toEqual({
      accessToken: "web-access",
      refreshToken: "web-refresh",
    });
    await secureTokenStore.clear();
    await expect(secureTokenStore.getTokens()).resolves.toEqual({
      accessToken: null,
      refreshToken: null,
    });
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
    expect(SecureStore.getItemAsync).not.toHaveBeenCalled();
    expect(SecureStore.deleteItemAsync).not.toHaveBeenCalled();
  });
});
