import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * 앱 안 글씨 크기 설정(마이페이지 → 글씨 크기).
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
};

export const useFontSizeStore = create<FontSizeState>()(
  persist(
    (set) => ({
      level: "normal",
      setLevel: (level) => set({ level }),
    }),
    {
      name: "ylmc-font-size",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ level: state.level }),
    },
  ),
);
