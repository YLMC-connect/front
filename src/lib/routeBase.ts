import { usePathname } from "expo-router";

/**
 * 탭 상세 화면(나눔·소모임·봉사·기도방)을 마이페이지 스택에서도 연다.
 * 마이페이지에서 탭 경로(/market/1)로 바로 가면 마이페이지가 닫히고 탭 스택에 상세만 남아,
 * 뒤로가기가 홈으로 가고 그 탭을 다시 눌러도 상세가 보인다. 그래서 마이페이지 안에서는
 * /mypage/market/1 처럼 같은 화면을 마이페이지 스택에 쌓고, 상세 안의 이동도 같은 앞부분을 붙인다.
 */
export function routeBaseOf(pathname: string): "" | "/mypage" {
  return pathname === "/mypage" || pathname.startsWith("/mypage/")
    ? "/mypage"
    : "";
}

export function useRouteBase(): "" | "/mypage" {
  return routeBaseOf(usePathname());
}

/** 소모임·봉사 상세 안에서 멤버·공지로 갈 때 쓰는 앞부분. 봉사 탭에서 열었으면 봉사 탭에 쌓는다. */
export function groupBaseOf(
  pathname: string,
): "/group" | "/volunteer" | "/mypage/group" {
  if (routeBaseOf(pathname)) return "/mypage/group";
  return pathname.startsWith("/volunteer/") ? "/volunteer" : "/group";
}

export function useGroupBase() {
  return groupBaseOf(usePathname());
}
