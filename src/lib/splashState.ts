import { useSyncExternalStore } from "react";

/**
 * 시작 로고(AnimatedSplash)를 다 걷어 냈는지. 루트 레이아웃이 걷어 낼 때 한 번 true 로 바꾼다.
 * 로그인 직후 띄우는 안내(글씨 크기 등)가 로고 위에 먼저 뜨지 않게, 끝난 뒤에만 띄우는 데 쓴다.
 */
let splashDone = false;
const listeners = new Set<() => void>();

export function markSplashDone() {
  if (splashDone) return;
  splashDone = true;
  listeners.forEach((listener) => listener());
}

export function useSplashDone(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => splashDone,
  );
}

/** 테스트용: 처음 상태로 되돌린다. */
export function resetSplashDoneForTest(done = false) {
  splashDone = done;
  listeners.forEach((listener) => listener());
}
