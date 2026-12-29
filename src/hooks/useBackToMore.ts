import { useRouter } from "expo-router";

/**
 * 더보기에서 여는 첫 화면(기도·삶공부)의 뒤로가기. 온 곳으로 돌아가고,
 * 링크로 바로 열려 돌아갈 곳이 없으면 더보기로 간다.
 */
export function useBackToMore() {
  const router = useRouter();
  return () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/more");
  };
}
