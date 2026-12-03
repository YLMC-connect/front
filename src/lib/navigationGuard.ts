import { router } from "expo-router";

/**
 * 버튼을 빠르게 두 번 눌러 같은 화면이 두 번 쌓이거나(마이페이지 등) 뒤로가 두 번 되는 것을 막는다.
 * `useRouter()` 와 `router` 는 expo-router 의 같은 객체라, 앱 시작 때 한 번 감싸면 모든 화면 이동에 적용된다.
 * 들어가기(push·navigate)와 뒤로(back)는 잠금을 따로 둔다. 등록 뒤 `back()` 하고 바로 `push()` 하는 흐름이 있어서다.
 */
export const NAVIGATION_LOCK_MS = 500;

type LockKind = "forward" | "back";

const lockedUntil: Record<LockKind, number> = { forward: 0, back: 0 };

/** 잠겨 있지 않으면 잠그고 true. 잠금 시간 안에 다시 부르면 false. */
export function tryAcquireNavigation(kind: LockKind, now = Date.now()) {
  if (now < lockedUntil[kind]) return false;
  lockedUntil[kind] = now + NAVIGATION_LOCK_MS;
  return true;
}

export function resetNavigationGuard() {
  lockedUntil.forward = 0;
  lockedUntil.back = 0;
}

const GUARDED: readonly {
  method: "push" | "navigate" | "back";
  kind: LockKind;
}[] = [
  { method: "push", kind: "forward" },
  { method: "navigate", kind: "forward" },
  { method: "back", kind: "back" },
];

let installed = false;

/** 루트 레이아웃에서 한 번 부른다. 여러 번 불러도 한 번만 감싼다. */
export function installNavigationGuard(
  target: Record<string, unknown> = router,
) {
  if (installed) return;
  installed = true;
  for (const { method, kind } of GUARDED) {
    const original = target[method];
    if (typeof original !== "function") continue;
    target[method] = (...args: unknown[]) => {
      if (!tryAcquireNavigation(kind)) return;
      return (original as (...a: unknown[]) => unknown)(...args);
    };
  }
}

/** 테스트 전용: 설치 상태를 되돌린다. */
export function resetNavigationGuardInstallForTest() {
  installed = false;
  resetNavigationGuard();
}
