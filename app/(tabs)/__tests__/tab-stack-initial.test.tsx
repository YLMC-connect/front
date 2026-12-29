import { act } from "@testing-library/react-native";
import { router, Stack, Tabs, type Href } from "expo-router";
import { renderRouter } from "expo-router/testing-library";
import { unstable_settings as groupSettings } from "../group/_layout";
import { unstable_settings as volunteerSettings } from "../volunteer/_layout";
import { unstable_settings as lifeStudySettings } from "../../life-study/_layout";
import { unstable_settings as marketSettings } from "../market/_layout";
import { unstable_settings as prayerSettings } from "../../prayer/_layout";

jest.unmock("expo-router");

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
    ["volunteer", volunteerSettings],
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

  it.each([
    ["prayer", prayerSettings],
    ["life-study", lifeStudySettings],
  ])(
    "%s 은 더보기 위에 쌓이고, 뒤로 가면 더보기로 돌아온다",
    (name, settings) => {
      const result = renderRouter(
        {
          _layout: StackLayout,
          "(tabs)/_layout": TabsLayout,
          "(tabs)/index": Empty,
          "(tabs)/more": Empty,
          [`${name}/_layout`]: {
            default: StackLayout,
            unstable_settings: settings,
          },
          [`${name}/index`]: Empty,
          [`${name}/[id]`]: Empty,
        },
        { initialUrl: "/more" },
      );
      act(() => router.push(`/${name}` as Href));
      expect(result.getPathname()).toBe(`/${name}`);
      act(() => router.push(`/${name}/1` as Href));
      expect(result.getPathname()).toBe(`/${name}/1`);
      act(() => router.back());
      expect(result.getPathname()).toBe(`/${name}`);
      act(() => router.back());
      expect(result.getPathname()).toBe("/more");
    },
  );
});
