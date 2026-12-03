import { useIsFocused } from "expo-router";
import { useEffect, useRef } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Ellipse, Path } from "react-native-svg";
import { theme } from "../../constants/theme";
import { subscribeTouchGaze } from "../../lib/touchGaze";

/**
 * 화면 안에 두는 작은 로고(로그인 제목 위, 홈 머리줄).
 * 가만히 있다가 몇 초마다 두 번 깜빡이고 열린 문 쪽을 본다.
 * 화면을 누르거나 끌면 눈이 그 손가락 쪽을 본다(루트 레이아웃이 터치를 넘겨 준다).
 * 동작 줄이기가 켜져 있으면 움직이지 않는다.
 */

/** 좌표는 assets/brand/logo-mark.svg 와 같다. 둘레 여백만 잘라 보여 준다. */
const VIEW_BOX = { x: 16, y: 22, w: 88, h: 76 };
const LEAF = "M78.5 31L102.5 24V96L78.5 89Z";
const D_PATH = "M70.5 34H30.5Q22.5 34 22.5 42V78Q22.5 86 30.5 86H70.5";
const MOUTH = "M42 68Q50 73 58 66";
const EYE_Y = 55;
const EYE_LEFT_X = 41;
const EYE_RIGHT_X = 57;
const EYE_R = 4.6;
const FACE_X = (EYE_LEFT_X + EYE_RIGHT_X) / 2;

/** 눈이 움직이는 최대 거리(로고 좌표). ㄷ 획 안쪽을 넘지 않는다. */
const MAX_LOOK_X = 5;
const MAX_LOOK_Y = 4;
/** 손가락이 이만큼(pt) 떨어지면 끝까지 본다. 가까우면 덜 움직인다. */
const FULL_LOOK_DISTANCE = 120;
/** 문 쪽(오른쪽 위)을 볼 때 눈 위치. */
const DOOR_LOOK = { x: 4, y: -3 };

/** 처음 깜빡일 때까지, 그 뒤 다음 깜빡임까지(ms). */
const FIRST_IDLE_MS = 1500;
const IDLE_GAP_MS = 6000;
/** 손을 떼고 눈이 가운데로 돌아오기 전에 기다리는 시간(ms). */
const RETURN_DELAY_MS = 700;

export const LOGO_MARK_ASPECT = VIEW_BOX.w / VIEW_BOX.h;

const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

function useEyeProps(
  cx: number,
  lookX: SharedValue<number>,
  lookY: SharedValue<number>,
  blink: SharedValue<number>,
) {
  return useAnimatedProps(() => ({
    cx: cx + lookX.value,
    cy: EYE_Y + lookY.value,
    ry: EYE_R * (1 - 0.85 * blink.value),
  }));
}

export function AnimatedLogoMark({
  height,
  testID = "logo-mark",
}: {
  /** 로고 높이(pt). 너비는 비율에 맞춰 정해진다. */
  height: number;
  testID?: string;
}) {
  const width = height * LOGO_MARK_ASPECT;
  const reduceMotion = useReducedMotion();
  // 탭을 옮겨도 홈은 마운트된 채 남는다. 화면에 보일 때만 타이머·터치 구독을 돌린다.
  const isFocused = useIsFocused();
  const still = reduceMotion || !isFocused;
  const viewRef = useRef<View>(null);
  const lookX = useSharedValue(0);
  const lookY = useSharedValue(0);
  const blink = useSharedValue(0);

  // 가끔: 깜빡깜빡 → 문 쪽을 잠깐 봄 → 제자리.
  const touching = useRef(false);
  useEffect(() => {
    if (still) {
      // 움직이던 중에 화면을 떠나도 돌아왔을 때 눈이 제자리에 있게 한다.
      lookX.value = 0;
      lookY.value = 0;
      blink.value = 0;
      // 누른 채로 화면을 떠나면 end 를 못 받으므로 여기서 같이 풀어 둔다.
      touching.current = false;
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    const close = { duration: 80, easing: Easing.in(Easing.quad) };
    const open = { duration: 120, easing: Easing.out(Easing.quad) };
    const move = { duration: 260, easing: Easing.inOut(Easing.cubic) };
    const play = () => {
      if (!touching.current) {
        blink.value = withSequence(
          withTiming(1, close),
          withTiming(0, open),
          withDelay(120, withTiming(1, close)),
          withTiming(0, open),
        );
        lookX.value = withDelay(
          600,
          withSequence(
            withTiming(DOOR_LOOK.x, move),
            withDelay(1400, withTiming(0, move)),
          ),
        );
        lookY.value = withDelay(
          600,
          withSequence(
            withTiming(DOOR_LOOK.y, move),
            withDelay(1400, withTiming(0, move)),
          ),
        );
      }
      timer = setTimeout(play, IDLE_GAP_MS);
    };
    timer = setTimeout(play, FIRST_IDLE_MS);
    return () => clearTimeout(timer);
  }, [blink, lookX, lookY, still]);

  // 누른 곳 따라보기. 로고 위치는 손가락을 댈 때 한 번 재고, 떼면 버린다.
  useEffect(() => {
    if (still) return;
    let face: { x: number; y: number } | null = null;
    let measuring = false;
    let last: { x: number; y: number } | null = null;
    const follow = { duration: 180, easing: Easing.out(Easing.cubic) };

    const lookAt = (x: number, y: number) => {
      if (!face) return;
      const dx = x - face.x;
      const dy = y - face.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 1) return;
      const reach = Math.min(1, distance / FULL_LOOK_DISTANCE);
      lookX.value = withTiming((dx / distance) * MAX_LOOK_X * reach, follow);
      lookY.value = withTiming((dy / distance) * MAX_LOOK_Y * reach, follow);
    };

    return subscribeTouchGaze((event) => {
      if (event.type === "end") {
        touching.current = false;
        face = null;
        last = null;
        const back = { duration: 300, easing: Easing.inOut(Easing.cubic) };
        lookX.value = withDelay(RETURN_DELAY_MS, withTiming(0, back));
        lookY.value = withDelay(RETURN_DELAY_MS, withTiming(0, back));
        return;
      }
      touching.current = true;
      last = { x: event.x, y: event.y };
      if (face) {
        lookAt(event.x, event.y);
        return;
      }
      if (measuring || !viewRef.current) return;
      measuring = true;
      viewRef.current.measureInWindow((px, py, w, h) => {
        measuring = false;
        if (!touching.current || w === 0) return;
        face = {
          x: px + ((FACE_X - VIEW_BOX.x) / VIEW_BOX.w) * w,
          y: py + ((EYE_Y - VIEW_BOX.y) / VIEW_BOX.h) * h,
        };
        if (last) lookAt(last.x, last.y);
      });
    });
  }, [lookX, lookY, still]);

  const leftEyeProps = useEyeProps(EYE_LEFT_X, lookX, lookY, blink);
  const rightEyeProps = useEyeProps(EYE_RIGHT_X, lookX, lookY, blink);

  return (
    <View
      ref={viewRef}
      testID={testID}
      collapsable={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width, height }}
    >
      <Svg
        width={width}
        height={height}
        viewBox={`${VIEW_BOX.x} ${VIEW_BOX.y} ${VIEW_BOX.w} ${VIEW_BOX.h}`}
      >
        <Path d={LEAF} fill={theme.colors.primary200} />
        <Path
          d={D_PATH}
          fill="none"
          stroke={theme.colors.primary}
          strokeWidth={10}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <AnimatedEllipse
          animatedProps={leftEyeProps}
          cx={EYE_LEFT_X}
          cy={EYE_Y}
          rx={EYE_R}
          ry={EYE_R}
          fill={theme.colors.primary900}
        />
        <AnimatedEllipse
          animatedProps={rightEyeProps}
          cx={EYE_RIGHT_X}
          cy={EYE_Y}
          rx={EYE_R}
          ry={EYE_R}
          fill={theme.colors.primary900}
        />
        <Path
          d={MOUTH}
          fill="none"
          stroke={theme.colors.primary900}
          strokeWidth={5}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}
