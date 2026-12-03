import { useReducedMotion } from "react-native-reanimated";
import { theme } from "../constants/theme";

/**
 * 스택 화면 넘어감: 옆으로 밀기(slide_from_right), 안드로이드 300ms(느림).
 * 동작 줄이기면 밀지 않고 흐려졌다 나타남(fade) 200ms. iOS 는 시스템 시간을 쓴다.
 */
export function stackAnimationOptions(reduceMotion: boolean) {
  return reduceMotion
    ? ({
        animation: "fade",
        animationDuration: theme.motion.duration.base,
      } as const)
    : ({
        animation: "slide_from_right",
        animationDuration: theme.motion.duration.slow,
      } as const);
}

export function useStackAnimation() {
  return stackAnimationOptions(useReducedMotion());
}
