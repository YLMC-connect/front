import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { theme } from "../../constants/theme";

export type MoreIconName =
  | "prayer"
  | "life-study"
  | "dawn"
  | "calendar"
  | "activity"
  | "faq";

const c = theme.colors;
const white = c.onPrimary;

/**
 * 더보기 전용 그림. 선 아이콘(AppIcon) 대신 속을 채운 큰 그림에 기능마다 다른 바탕색을 써서,
 * 글씨를 읽기 전에 색과 모양으로 찾게 한다. 그림은 48×48 안에 그린다.
 */
const icons: Record<MoreIconName, { background: string; glyph: ReactNode }> = {
  // 하트 안의 십자가
  prayer: {
    background: c.primary,
    glyph: (
      <>
        <Path
          d="M24 42C22 40.6 5 29.6 5 17.8C5 11.3 10 7 15.4 7C19 7 22.2 8.9 24 11.8C25.8 8.9 29 7 32.6 7C38 7 43 11.3 43 17.8C43 29.6 26 40.6 24 42Z"
          fill={white}
        />
        <Path
          d="M24 16V31M18.5 21H29.5"
          stroke={c.primary}
          strokeWidth={4}
          strokeLinecap="round"
        />
      </>
    ),
  },
  // 펼친 책
  "life-study": {
    background: c.chart2,
    glyph: (
      <>
        <Path
          d="M22.5 13.5C18.5 10.2 12.5 9 6.5 9.4C5.1 9.5 4 10.6 4 12V34C4 35.5 5.2 36.6 6.7 36.5C12.6 36.2 18 37.2 22.5 40Z"
          fill={white}
        />
        <Path
          d="M25.5 13.5C29.5 10.2 35.5 9 41.5 9.4C42.9 9.5 44 10.6 44 12V34C44 35.5 42.8 36.6 41.3 36.5C35.4 36.2 30 37.2 25.5 40Z"
          fill={c.thumb2}
        />
        <Path
          d="M9.5 17.5C12.2 17.5 14.8 18 17 19M9.5 24.5C12.2 24.5 14.8 25 17 26"
          stroke={c.chart2}
          strokeWidth={2.8}
          strokeLinecap="round"
        />
      </>
    ),
  },
  // 언덕 위로 떠오르는 해
  dawn: {
    background: c.primary800,
    glyph: (
      <>
        <Path
          d="M24 4V8.5M8.4 11.4L11.6 14.6M39.6 11.4L36.4 14.6"
          stroke={c.warning200}
          strokeWidth={3.4}
          strokeLinecap="round"
        />
        <Circle cx={24} cy={26} r={11.5} fill={c.warning200} />
        <Path
          d="M3 33C10 27.5 17 27.5 24 31.5C31 35.5 38 35 45 30V38C45 40.2 43.2 42 41 42H7C4.8 42 3 40.2 3 38Z"
          fill={c.primary400}
        />
      </>
    ),
  },
  // 넘기는 달력
  calendar: {
    background: c.surfaceSubtle,
    glyph: (
      <>
        <Rect x={6} y={8} width={36} height={35} rx={7} fill={white} />
        <Path
          d="M13 8H35C38.9 8 42 11.1 42 15V19H6V15C6 11.1 9.1 8 13 8Z"
          fill={c.danger500}
        />
        <Path
          d="M15.5 5V11M32.5 5V11"
          stroke={c.danger700}
          strokeWidth={3.6}
          strokeLinecap="round"
        />
        <Circle cx={15} cy={26.5} r={2.6} fill={c.neutral300} />
        <Circle cx={24} cy={26.5} r={2.6} fill={c.neutral300} />
        <Circle cx={33} cy={26.5} r={2.6} fill={c.neutral300} />
        <Circle cx={15} cy={35} r={2.6} fill={c.neutral300} />
        <Circle cx={24} cy={35} r={3.6} fill={c.danger500} />
      </>
    ),
  },
  // 시계
  activity: {
    background: c.chart4,
    glyph: (
      <>
        <Circle cx={24} cy={24} r={19} fill={white} />
        <Path
          d="M24 13.5V24.5L31 29"
          stroke={c.chart4}
          strokeWidth={4.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </>
    ),
  },
  // 물음표 말풍선
  faq: {
    background: c.surfaceSubtle,
    glyph: (
      <>
        <Path
          d="M24 5C12.4 5 4 12.6 4 22.2C4 27.6 6.7 32.3 11 35.4L9.8 41.6C9.6 42.8 10.8 43.7 11.9 43.1L19.2 39C20.7 39.3 22.3 39.4 24 39.4C35.6 39.4 44 31.8 44 22.2C44 12.6 35.6 5 24 5Z"
          fill={c.primary500}
        />
        <Path
          d="M18.8 18.2C18.8 15.2 21.1 13.2 24.1 13.2C27.1 13.2 29.3 15.1 29.3 17.8C29.3 21.6 24.2 21.6 24.2 25.4"
          stroke={white}
          strokeWidth={3.8}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={24.2} cy={31.6} r={2.4} fill={white} />
      </>
    ),
  },
};

export function MoreIcon({ name }: { name: MoreIconName }) {
  const { background, glyph } = icons[name];
  return (
    <View style={[styles.tile, { backgroundColor: background }]}>
      <Svg width={42} height={42} viewBox="0 0 48 48" fill="none">
        {glyph}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: 64,
    height: 64,
    borderRadius: theme.radius.lg,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
  },
});
