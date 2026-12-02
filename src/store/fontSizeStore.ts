import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * 앱 안 글씨 크기 설정(마이페이지 맨 위 · 첫 로그인 안내 · 읽는 화면 버튼).
 * 아이폰 설정의 글씨 크기(시스템 배율)는 RN 이 따로 곱하므로, 여기 배율은 그 위에 한 번 더 곱해진다.
 */
export type FontSizeLevel = "normal" | "large" | "xlarge";

export const FONT_SIZE_OPTIONS: readonly {
  key: FontSizeLevel;
  label: string;
  scale: number;
}[] = [
  { key: "normal", label: "기본", scale: 1 },
  { key: "large", label: "크게", scale: 1.15 },
  { key: "xlarge", label: "아주 크게", scale: 1.3 },
];

export function fontScaleForLevel(level: FontSizeLevel | undefined): number {
  return FONT_SIZE_OPTIONS.find((option) => option.key === level)?.scale ?? 1;
}

export function fontSizeLabel(level: FontSizeLevel | undefined): string {
  return (
    FONT_SIZE_OPTIONS.find((option) => option.key === level)?.label ?? "기본"
  );
}

type FontSizeState = {
  level: FontSizeLevel;
  setLevel: (level: FontSizeLevel) => void;
  /** 로그인 직후 한 번 띄우는 글씨 크기 안내를 이미 봤는지(고르거나 닫으면 true). */
  promptSeen: boolean;
  markPromptSeen: () => void;
};

export const useFontSizeStore = create<FontSizeState>()(
  persist(
    (set) => ({
      level: "normal",
      setLevel: (level) => set({ level }),
      promptSeen: false,
      markPromptSeen: () => set({ promptSeen: true }),
    }),
    {
      name: "ylmc-font-size",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        level: state.level,
        promptSeen: state.promptSeen,
      }),
    },
  ),
);

/** 기기에 저장된 설정을 다 읽었는지. 읽기 전 기본값(promptSeen=false)으로 안내가 잘못 뜨지 않게 한다. */
export function useFontSizeHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useFontSizeStore.persist.onFinishHydration(onChange),
    () => useFontSizeStore.persist.hasHydrated(),
  );
}
