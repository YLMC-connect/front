import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  interpolateColor,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Ellipse, G, Path, Rect } from "react-native-svg";
import { theme } from "../../constants/theme";
import { AppText } from "../ui/app-text";

/**
 * 앱을 켤 때 보여 주는 로고 애니메이션.
 * 닫힌 ㅁ → 오른쪽 획이 문짝으로 열림 → 눈 → 미소(이때 아래에 앱 이름이 떠오름) → 깜빡.
 * 시스템 스플래시(assets/brand/splash-icon.png, 닫힌 ㅁ)와 같은 크기·자리에서 시작해 이어 보인다.
 */

/** 로고 좌표(120 기준). assets/brand/*.svg 와 같은 값. */
const STROKE = 10;
const LEAF_W = 24;
const L = 34;
const R = 82;
const T = 34;
const B = 86;
const CORNER = 8;
const SKEW = 7;
const HINGE_X = R + STROKE / 2 + 3;
const FACE_X = 60.5;
const CLOSED_DX = 2;
const OPEN_DX = 60 - (L - STROKE / 2 + (HINGE_X + LEAF_W)) / 2;

/** 시스템 스플래시 imageWidth 와 같아야 이어 보인다(app.config.ts). */
const LOGO_SIZE = 200;
/** 화면 가운데에서 앱 이름 윗변까지(pt). ㅁ 아랫변(가운데 + 43)보다 조금 아래. */
const NAME_OFFSET = 64;
/** 이름이 떠오르는 거리(pt). */
const NAME_RISE = 8;

/** 단계별 시각(ms). 전체 TOTAL 이 지나면 사라질 수 있다. */
const OPEN_START = 250;
const OPEN_END = 950;
const EYES_START = 850;
const EYES_END = 1150;
const MOUTH_START = 1050;
const MOUTH_END = 1400;
const NAME_START = 1150;
const NAME_END = 1550;
const BLINK_START = 1700;
const BLINK_END = 1900;
export const SPLASH_TOTAL_MS = 2100;
const REDUCED_MS = 600;

const D_PATH = `M${R} ${T}H${L + CORNER}Q${L} ${T} ${L} ${T + CORNER}V${B - CORNER}Q${L} ${B} ${L + CORNER} ${B}H${R}`;

const AnimatedG = Animated.createAnimatedComponent(G);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);

function phase(ms: number, start: number, end: number) {
  "worklet";
  return interpolate(ms, [start, end], [0, 1], Extrapolation.CLAMP);
}

function lerp(a: number, b: number, u: number) {
  "worklet";
  return a + (b - a) * u;
}

const openEase = Easing.inOut(Easing.cubic);
const popEase = Easing.out(Easing.back(1.9));
const drawEase = Easing.out(Easing.cubic);

/** 눈: 톡 튀어나온 뒤 한 번 깜빡인다. */
function useEyeProps(ms: SharedValue<number>, offset: number) {
  return useAnimatedProps(() => {
    const e = phase(ms.value, EYES_START, EYES_END);
    const scale = e > 0 ? popEase(e) : 0;
    const blink = phase(ms.value, BLINK_START, BLINK_END);
    const squash =
      blink > 0 && blink < 1 ? 1 - 0.85 * Math.sin(Math.PI * blink) : 1;
    const r = 4.6 * Math.max(scale, 0);
    return { cx: FACE_X + offset, rx: r, ry: r * squash };
  });
}

export function AnimatedSplash({
  ready,
  fontsReady = true,
  onDone,
}: {
  /** 글꼴·로그인 확인이 끝났는지. 애니메이션이 끝나도 준비 전이면 기다린다. */
  ready: boolean;
  /** 글꼴이 준비됐는지. 준비 전에는 앱 이름을 그리지 않는다(시스템 글꼴로 먼저 그려지지 않게). */
  fontsReady?: boolean;
  onDone: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const ms = useSharedValue(reduceMotion ? SPLASH_TOTAL_MS : 0);
  const fade = useSharedValue(1);
  const [played, setPlayed] = useState(false);

  useEffect(() => {
    if (!reduceMotion) {
      ms.value = withTiming(SPLASH_TOTAL_MS, {
        duration: SPLASH_TOTAL_MS,
        easing: Easing.linear,
      });
    }
    const timer = setTimeout(
      () => setPlayed(true),
      reduceMotion ? REDUCED_MS : SPLASH_TOTAL_MS,
    );
    return () => clearTimeout(timer);
  }, [ms, reduceMotion]);

  useEffect(() => {
    if (!played || !ready) return;
    fade.value = withTiming(
      0,
      {
        duration: theme.motion.duration.base,
        easing: Easing.out(Easing.cubic),
      },
      (finished) => {
        if (finished) runOnJS(onDone)();
      },
    );
  }, [fade, onDone, played, ready]);

  const rootStyle = useAnimatedStyle(() => ({ opacity: fade.value }));

  const nameStyle = useAnimatedStyle(() => {
    const n = drawEase(phase(ms.value, NAME_START, NAME_END));
    return {
      opacity: n,
      transform: [{ translateY: (1 - n) * NAME_RISE }],
    };
  });

  // 로고 전체 이동은 SVG G 의 transform 대신 바깥 View 스타일로 준다.
  // G 에 animatedProps 로 transform 을 넘기면 기기에 따라 이동이 안 보일 수 있다.
  const logoStyle = useAnimatedStyle(() => {
    const o = openEase(phase(ms.value, OPEN_START, OPEN_END));
    return {
      transform: [
        { translateX: (lerp(CLOSED_DX, OPEN_DX, o) * LOGO_SIZE) / 120 },
      ],
    };
  });

  // 열리기 시작하는 순간 닫힌 ㅁ(네 모서리 둥근 사각형)을 열린 ㄷ+문짝으로 한 번에 바꾼다.
  // 그 순간 두 모양은 거의 같아서 바뀌는 게 보이지 않고, 겹쳐 바꾸면 반투명해져 연해 보인다.
  const closedProps = useAnimatedProps(() => ({
    opacity: ms.value < OPEN_START ? 1 : 0,
  }));
  const openProps = useAnimatedProps(() => ({
    opacity: ms.value < OPEN_START ? 0 : 1,
  }));

  const leafProps = useAnimatedProps(() => {
    const o = openEase(phase(ms.value, OPEN_START, OPEN_END));
    const closed = [R, T, R, T, R, B, R, B];
    const opened = [
      HINGE_X,
      T - 3,
      HINGE_X + LEAF_W,
      T - 3 - SKEW,
      HINGE_X + LEAF_W,
      B + 3 + SKEW,
      HINGE_X,
      B + 3,
    ];
    // Polygon 의 points 는 react-native-svg 가 JS 에서 path 로 바꿔 그려서,
    // animatedProps 로 넘기면 기기에서 모양이 바뀌지 않는다. Path 의 d 로 직접 만든다.
    let d = "";
    for (let i = 0; i < 8; i += 2) {
      const x = lerp(closed[i], opened[i], o);
      const y = lerp(closed[i + 1], opened[i + 1], o);
      d += `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
    }
    d += "Z";
    const color = interpolateColor(
      o,
      [0, 1],
      [theme.colors.primary, theme.colors.primary200],
    );
    return {
      d,
      fill: color,
      stroke: color,
      strokeWidth: lerp(STROKE, 0.01, o),
    };
  });

  const leftEyeProps = useEyeProps(ms, -8);
  const rightEyeProps = useEyeProps(ms, 8);

  const mouthProps = useAnimatedProps(() => {
    const m = drawEase(phase(ms.value, MOUTH_START, MOUTH_END));
    // 미소 곡선(2차 베지어)의 앞부분만 잘라 그려서 그려지는 듯 보이게 한다.
    const x0 = FACE_X - 7;
    const y0 = 68;
    const x1 = FACE_X + 1;
    const y1 = 73;
    const x2 = FACE_X + 9;
    const y2 = 66;
    const qx = lerp(x0, x1, m);
    const qy = lerp(y0, y1, m);
    const ex = lerp(qx, lerp(x1, x2, m), m);
    const ey = lerp(qy, lerp(y1, y2, m), m);
    return {
      d: `M${x0} ${y0}Q${qx.toFixed(2)} ${qy.toFixed(2)} ${ex.toFixed(2)} ${ey.toFixed(2)}`,
      strokeOpacity: m > 0.01 ? 1 : 0,
    };
  });

  return (
    <Animated.View
      testID="animated-splash"
      accessible
      accessibilityLabel="열린문커넥트"
      pointerEvents="none"
      style={[styles.root, rootStyle]}
      // 이 화면이 그려진 뒤에 시스템 스플래시를 내려야 그 사이 흰 화면이 끼지 않는다.
      onLayout={() => SplashScreen.hide()}
    >
      <Animated.View style={logoStyle}>
        <Svg width={LOGO_SIZE} height={LOGO_SIZE} viewBox="0 0 120 120">
          <G>
            <AnimatedRect
              animatedProps={closedProps}
              x={L}
              y={T}
              width={R - L}
              height={B - T}
              rx={CORNER}
              fill="none"
              stroke={theme.colors.primary}
              strokeWidth={STROKE}
            />
            <AnimatedG animatedProps={openProps}>
              <AnimatedPath animatedProps={leafProps} strokeLinejoin="round" />
              <Path
                d={D_PATH}
                fill="none"
                stroke={theme.colors.primary}
                strokeWidth={STROKE}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </AnimatedG>
            <AnimatedEllipse
              animatedProps={leftEyeProps}
              cy={55}
              fill={theme.colors.primary900}
            />
            <AnimatedEllipse
              animatedProps={rightEyeProps}
              cy={55}
              fill={theme.colors.primary900}
            />
            <AnimatedPath
              animatedProps={mouthProps}
              fill="none"
              stroke={theme.colors.primary900}
              strokeWidth={5}
              strokeLinecap="round"
            />
          </G>
        </Svg>
      </Animated.View>
      {fontsReady ? (
        <Animated.View style={[styles.name, nameStyle]}>
          {/* 이름 색은 홈 머리줄과 같다: "열린문" 글자색, "커넥트" 브랜드색. */}
          <AppText
            variant="display"
            numberOfLines={1}
            // 로고처럼 크기를 고정한다. 글씨 크기 설정·아이폰 배율을 받으면 말줄임되거나 도중에 크기가 바뀐다.
            scaleWithSetting={false}
            allowFontScaling={false}
          >
            열린문
            <AppText
              variant="display"
              tone="brand"
              scaleWithSetting={false}
              allowFontScaling={false}
            >
              커넥트
            </AppText>
          </AppText>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.surface,
  },
  // 로고 자리는 시스템 스플래시와 같아야 하므로 이름은 흐름에서 빼서 로고 아래에 둔다.
  name: {
    position: "absolute",
    top: "50%",
    left: 0,
    right: 0,
    marginTop: NAME_OFFSET,
    alignItems: "center",
  },
});
