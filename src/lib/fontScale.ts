import { useCallback, useSyncExternalStore } from "react";
import {
  Dimensions,
  PixelRatio,
  StyleSheet,
  useWindowDimensions,
  type StyleProp,
  type TextStyle,
} from "react-native";
import { fontScaleForLevel, useFontSizeStore } from "../store/fontSizeStore";

/**
 * 글자 크기 설정이 기본보다 크면 고정 높이를 그 비율만큼 키운다.
 * 기본(1) 이하에서는 그대로 둔다. 머리글·상단 고정 영역처럼 높이가 스크롤 계산에
 * 쓰이는 곳은 모두 이 함수를 거쳐야 위치 계산이 서로 어긋나지 않는다.
 */
export function scaleHeightForFont(height: number, fontScale: number) {
  return Math.round(height * Math.max(1, fontScale));
}

/**
 * 시스템 배율과 앱 배율을 곱한 값의 상한. 둘을 함께 키우면 4배가 넘어 머리글이 화면을 덮는다.
 * 글자와 고정 높이가 같은 상한을 써야 서로 어긋나지 않는다.
 */
export const MAX_FONT_SCALE = 2;

/** 바뀐 배율이 화면 크기 계산에 반영되기를 기다리는 시간. 바로 다시 그리면 예전 배율로 재서 또 잘린다. */
const SETTLE_MS = 300;
let settledScale = PixelRatio.getFontScale();
const listeners = new Set<() => void>();
let subscription: { remove: () => void } | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;

function subscribeToFontScale(listener: () => void) {
  listeners.add(listener);
  // 글자마다 듣지 않고 앱에서 한 번만 듣는다.
  subscription ??= Dimensions.addEventListener("change", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const next = PixelRatio.getFontScale();
      if (next === settledScale) return;
      settledScale = next;
      listeners.forEach((notify) => notify());
    }, SETTLE_MS);
  });
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    subscription?.remove();
    subscription = undefined;
    clearTimeout(timer);
  };
}

/**
 * 폰 설정의 글씨 배율. 앱을 켜 둔 채 설정을 바꾸면 이미 그린 글자는 예전 크기로 잰 자리에 남아 잘린다.
 * 글자 부품이 이 값을 key 로 써서 새로 그리면 바로 맞는다.
 */
export function useSystemFontScale() {
  return useSyncExternalStore(subscribeToFontScale, () => settledScale);
}

/** 앱 안 글씨 크기 설정 배율(기본 1). 글자에는 시스템 배율과 따로 곱한다. */
export function useAppFontScale() {
  const level = useFontSizeStore((state) => state.level);
  return fontScaleForLevel(level);
}

/** 화면에 실제로 보이는 글자 배율 = 아이폰 설정 배율 × 앱 설정 배율. */
export function useEffectiveFontScale() {
  const { fontScale } = useWindowDimensions();
  return Math.min(MAX_FONT_SCALE, fontScale * useAppFontScale());
}

/** 현재 글자 크기 설정(시스템 × 앱)으로 고정 높이를 키우는 함수를 돌려준다. */
export function useScaleHeightForFont() {
  const scale = useEffectiveFontScale();
  return useCallback(
    (height: number) => scaleHeightForFont(height, scale),
    [scale],
  );
}

/**
 * 글자 스타일의 fontSize·lineHeight 에 앱 배율을 곱한 덮어쓰기 스타일.
 * 배율이 1이거나 크기가 없으면 null(그대로 둔다).
 */
export function scaledTextOverride(
  style: StyleProp<TextStyle>,
  scale: number,
): TextStyle | null {
  if (scale === 1) return null;
  const flat = StyleSheet.flatten(style);
  if (!flat?.fontSize) return null;
  return {
    fontSize: Math.round(flat.fontSize * scale),
    ...(flat.lineHeight
      ? { lineHeight: Math.round(flat.lineHeight * scale) }
      : null),
  };
}
