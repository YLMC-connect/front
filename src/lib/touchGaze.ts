import type { GestureResponderEvent } from "react-native";

/**
 * 화면 어디를 눌렀는지 로고 눈(AnimatedLogoMark)에 알려 준다.
 * 루트 레이아웃의 바깥 View 가 터치를 '지켜보기만' 하고(응답자를 가로채지 않음) 여기로 넘긴다.
 */
export type TouchGazeEvent =
  | { type: "move"; x: number; y: number }
  | { type: "end" };

type Listener = (event: TouchGazeEvent) => void;

const listeners = new Set<Listener>();

export function subscribeTouchGaze(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit(event: TouchGazeEvent) {
  listeners.forEach((listener) => listener(event));
}

export function reportTouchMove(event: GestureResponderEvent) {
  if (listeners.size === 0) return;
  const { pageX, pageY } = event.nativeEvent;
  emit({ type: "move", x: pageX, y: pageY });
}

export function reportTouchEnd() {
  if (listeners.size === 0) return;
  emit({ type: "end" });
}
