import { useSplashDone } from "../../lib/splashState";
import { useAuthStore } from "../../store/authStore";
import {
  useFontSizeHydrated,
  useFontSizeStore,
} from "../../store/fontSizeStore";
import { FontSizeSheet } from "./FontSizeSheet";

/**
 * 로그인한 뒤 한 번만 글씨 크기를 묻는다. 확인이나 닫기를 누르면 기기에 저장해 다시 띄우지 않는다.
 * 기기 저장 값을 다 읽기 전에는 띄우지 않는다(이미 본 사람에게 깜빡 뜨지 않게). 시작 로고가 걷히기 전에도 띄우지 않는다.
 * 바텀시트 안은 크기별 예문 세 줄을 세로로 쌓아, 읽기 편한 줄을 바로 누르게 한다.
 */
export function FirstFontSizePrompt() {
  const isAuthenticated = useAuthStore(
    (state) => state.status === "authenticated",
  );
  const hydrated = useFontSizeHydrated();
  // 시작 로고가 다 걷힌 뒤에 띄운다(로고 위에 안내가 먼저 뜨지 않게)
  const splashDone = useSplashDone();
  const promptSeen = useFontSizeStore((state) => state.promptSeen);
  const markPromptSeen = useFontSizeStore((state) => state.markPromptSeen);

  return (
    <FontSizeSheet
      visible={isAuthenticated && hydrated && splashDone && !promptSeen}
      onClose={markPromptSeen}
      title="글씨 크기를 골라 주세요"
      message="마이페이지에서 언제든 다시 바꿀 수 있어요."
      pickerLayout="list"
      testID="first-font-size"
    />
  );
}
