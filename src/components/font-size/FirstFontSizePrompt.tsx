import { useAuthStore } from "../../store/authStore";
import {
  useFontSizeHydrated,
  useFontSizeStore,
} from "../../store/fontSizeStore";
import { FontSizeSheet } from "./FontSizeSheet";

/**
 * 로그인한 뒤 한 번만 글씨 크기를 묻는다. 확인이나 닫기를 누르면 기기에 저장해 다시 띄우지 않는다.
 * 기기 저장 값을 다 읽기 전에는 띄우지 않는다(이미 본 사람에게 깜빡 뜨지 않게).
 */
export function FirstFontSizePrompt() {
  const isAuthenticated = useAuthStore(
    (state) => state.status === "authenticated",
  );
  const hydrated = useFontSizeHydrated();
  const promptSeen = useFontSizeStore((state) => state.promptSeen);
  const markPromptSeen = useFontSizeStore((state) => state.markPromptSeen);

  return (
    <FontSizeSheet
      visible={isAuthenticated && hydrated && !promptSeen}
      onClose={markPromptSeen}
      title="글씨 크기를 골라 주세요"
      message="편하게 읽히는 크기를 눌러 보세요. 마이페이지 맨 위에서 언제든 다시 바꿀 수 있어요."
      testID="first-font-size"
    />
  );
}
