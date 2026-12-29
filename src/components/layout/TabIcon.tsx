import type { ReactNode } from "react";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";

export type TabIconName = "home" | "market" | "group" | "volunteer" | "more";

/** 하단 탭에서 고른 탭에 쓰는 속을 채운 그림. 고르지 않은 탭은 선 아이콘(`AppIcon`)이다. 색은 `color` 하나이고 24×24 안에 그린다. */
const glyphs: Record<TabIconName, ReactNode> = {
  // 문이 뚫린 집
  home: (
    <Path
      fillRule="evenodd"
      stroke="none"
      d="M10.7 2.45a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 9.97V19a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 19V9.97a2 2 0 0 1 .7-1.52ZM10.6 13.5a1 1 0 0 0-1 1v7h4.8v-7a1 1 0 0 0-1-1Z"
    />
  ),
  // 리본 자리가 비어 있는 선물 상자
  market: (
    <>
      <Path
        fill="none"
        d="M7.8 6.6a2 2 0 0 1 0-4.1C9.9 2.5 11.3 4.2 12 6.6C12.7 4.2 14.1 2.5 16.2 2.5a2 2 0 0 1 0 4.1"
      />
      <Path
        stroke="none"
        d="M4 7h7v4.4H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1ZM13 7h7a1 1 0 0 1 1 1v2.4a1 1 0 0 1-1 1h-7ZM4.2 13H11v8.5H6.7A2.5 2.5 0 0 1 4.2 19ZM13 13h6.8v6a2.5 2.5 0 0 1-2.5 2.5H13Z"
      />
    </>
  ),
  // 나란히 선 두 사람
  group: (
    <G stroke="none">
      <Circle cx={8.8} cy={7.4} r={4.3} />
      <Path d="M1.5 19.6C1.5 16 4.7 13.4 8.8 13.4S16.1 16 16.1 19.6c0 .9-.7 1.4-1.6 1.4H3.1c-.9 0-1.6-.5-1.6-1.4Z" />
      <Path d="M15 3.4a4 4 0 0 1 0 8a6.1 6.1 0 0 0 0-8ZM16.6 13.4c3.4.4 5.9 2.9 5.9 6.1c0 .9-.7 1.5-1.6 1.5h-3.2c.3-.5.4-1 .4-1.5c0-2.5-.6-4.6-1.5-6.1Z" />
    </G>
  ),
  // 땅에서 돋은 새싹
  volunteer: (
    <>
      <Path
        stroke="none"
        d="M12.6 10.4V8.6A5.8 5.8 0 0 1 18.4 2.8H20a1 1 0 0 1 1 1v1A5.8 5.8 0 0 1 15.2 10.6ZM11.6 13.6A6.2 6.2 0 0 1 3 8.2a.9.9 0 0 1 .8-1A7 7 0 0 1 11.6 13.6Z"
      />
      <Path fill="none" d="M15.6 8C13.2 9.6 12 11.6 12 14v6.6M4.5 21h15" />
    </>
  ),
  // 네모 네 칸
  more: (
    <G stroke="none">
      <Rect x={3} y={3} width={8} height={8} rx={2.2} />
      <Rect x={13} y={3} width={8} height={8} rx={2.2} />
      <Rect x={3} y={13} width={8} height={8} rx={2.2} />
      <Rect x={13} y={13} width={8} height={8} rx={2.2} />
    </G>
  ),
};

export function TabIcon({
  name,
  color,
  size = 22,
}: {
  name: TabIconName;
  color: string;
  size?: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {glyphs[name]}
    </Svg>
  );
}
