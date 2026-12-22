import { useEffect, useRef } from "react";
import { AccessibilityInfo, Platform } from "react-native";

/**
 * 화면에 새로 나타난 문구(완료 알림·입력 오류)를 VoiceOver 가 소리로 읽게 한다.
 * Android 는 그 문구에 `accessibilityLiveRegion="polite"` 를 붙이면 TalkBack 이 읽지만 iOS 에는 그런 속성이 없다.
 * 방금 누른 버튼 이름에 끊기지 않게 앞말이 끝난 뒤 읽는다.
 */
export function useAnnounce(
  message?: string,
  /** 처음 보일 때는 읽지 않고 바뀔 때만 읽는다(달력의 달 이름). */
  { onlyChanges = false }: { onlyChanges?: boolean } = {},
) {
  const first = useRef(true);
  useEffect(() => {
    const isFirst = first.current;
    first.current = false;
    if (!message || Platform.OS !== "ios" || (isFirst && onlyChanges)) return;
    AccessibilityInfo.announceForAccessibilityWithOptions(message, {
      queue: true,
    });
  }, [message, onlyChanges]);
}
