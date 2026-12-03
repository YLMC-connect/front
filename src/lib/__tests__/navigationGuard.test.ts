import {
  NAVIGATION_LOCK_MS,
  installNavigationGuard,
  resetNavigationGuardInstallForTest,
  tryAcquireNavigation,
} from "../navigationGuard";

describe("navigationGuard", () => {
  beforeEach(() => {
    resetNavigationGuardInstallForTest();
  });

  it("잠금 시간 안의 두 번째 이동은 막고, 지나면 다시 허용한다", () => {
    expect(tryAcquireNavigation("forward", 1000)).toBe(true);
    expect(tryAcquireNavigation("forward", 1000 + NAVIGATION_LOCK_MS - 1)).toBe(
      false,
    );
    expect(tryAcquireNavigation("forward", 1000 + NAVIGATION_LOCK_MS)).toBe(
      true,
    );
  });

  it("들어가기와 뒤로는 잠금을 따로 쓴다", () => {
    expect(tryAcquireNavigation("back", 1000)).toBe(true);
    expect(tryAcquireNavigation("forward", 1001)).toBe(true);
  });

  it("빠르게 두 번 push 하면 한 번만 이동한다", () => {
    const push = jest.fn();
    const back = jest.fn();
    const replace = jest.fn();
    const target: Record<string, unknown> = { push, back, replace };
    installNavigationGuard(target);

    (target.push as (href: string) => void)("/mypage");
    (target.push as (href: string) => void)("/mypage");
    (target.back as () => void)();
    (target.back as () => void)();
    (target.replace as (href: string) => void)("/login");
    (target.replace as (href: string) => void)("/login");

    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith("/mypage");
    expect(back).toHaveBeenCalledTimes(1);
    // replace 는 감싸지 않는다(등록·로그인 뒤 자동 이동)
    expect(replace).toHaveBeenCalledTimes(2);
  });
});
