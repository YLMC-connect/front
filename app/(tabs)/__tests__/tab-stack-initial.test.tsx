jest.unmock("expo-router");

import { Stack, Tabs } from "expo-router";
import { renderRouter } from "expo-router/testing-library";
import { unstable_settings as groupSettings } from "../group/_layout";
import { unstable_settings as lifeStudySettings } from "../life-study/_layout";
import { unstable_settings as marketSettings } from "../market/_layout";
import { unstable_settings as prayerSettings } from "../prayer/_layout";

const StackLayout = () => <Stack screenOptions={{ headerShown: false }} />;
const TabsLayout = () => <Tabs />;
const Empty = () => null;

type RouteState = {
  routes: { name: string; state?: RouteState }[];
};

/** 탭 안 스택에 쌓인 화면 이름. */
function tabStack(state: unknown, tab: string): string[] {
  const root = state as RouteState;
  const tabs = root.routes[0]?.state?.routes[0]?.state;
  const stack = tabs?.routes.find((route) => route.name === tab)?.state;
  return stack?.routes.map((route) => route.name) ?? [];
}

describe("탭 스택 첫 화면", () => {
  it.each([
    ["market", marketSettings],
    ["group", groupSettings],
    ["prayer", prayerSettings],
    ["life-study", lifeStudySettings],
  ])("%s 상세를 링크로 바로 열어도 아래에 목록이 깔린다", (tab, settings) => {
    const result = renderRouter(
      {
        _layout: StackLayout,
        "(tabs)/_layout": TabsLayout,
        "(tabs)/index": Empty,
        [`(tabs)/${tab}/_layout`]: {
          default: StackLayout,
          unstable_settings: settings,
        },
        [`(tabs)/${tab}/index`]: Empty,
        [`(tabs)/${tab}/[id]`]: Empty,
      },
      { initialUrl: `/${tab}/1` },
    );
    expect(tabStack(result.getRouterState(), tab)).toEqual(["index", "[id]"]);
  });
});
