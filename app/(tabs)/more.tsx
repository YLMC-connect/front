import { AppIcon, type AppIconName } from "@/components/ui/app-icon";
import { BlurTargetView } from "expo-blur";
import { useRouter, useScrollToTop, type Href } from "expo-router";
import { useRef } from "react";
import { type ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Screen } from "../../src/components/layout/Screen";
import { useTabBlurTarget } from "../../src/components/layout/TabBlurTargetContext";
import { AppText, Avatar, MotionPressable } from "../../src/components/ui";
import { PageScrollView } from "../../src/components/ui/no-scroll-edge";
import { theme } from "../../src/constants/theme";
import {
  useAndroidBottomInset,
  withBottomInset,
} from "../../src/hooks/useAndroidBottomInset";
import { useEffectiveFontScale } from "../../src/lib/fontScale";
import { useAuthStore } from "../../src/store/authStore";

type MoreItem = {
  key: string;
  label: string;
  icon: AppIconName;
  href: Href;
  background: string;
  color: string;
};

const { colors } = theme;

/** 새 기능은 여기에 한 줄 더한다. 아직 쓸 수 없는 기능은 넣지 않는다. */
const items: readonly MoreItem[] = [
  {
    key: "prayer",
    label: "기도",
    icon: "hands-pray",
    href: "/prayer",
    background: colors.primary,
    color: colors.onPrimary,
  },
  {
    key: "life-study",
    label: "삶공부",
    icon: "menu-book",
    href: "/life-study",
    background: colors.success600,
    color: colors.onPrimary,
  },
  {
    key: "dawn",
    label: "새벽기도",
    icon: "sunrise",
    href: "/dawn",
    background: colors.warning100,
    color: colors.warningText,
  },
  {
    key: "calendar",
    label: "캘린더",
    icon: "calendar",
    href: "/calendar",
    background: colors.primarySubtle,
    color: colors.primaryStrong,
  },
  {
    key: "activity",
    label: "활동 내역",
    icon: "history",
    href: "/mypage/activity",
    background: colors.primarySubtle,
    color: colors.primaryStrong,
  },
  {
    key: "faq",
    label: "자주 묻는 질문",
    icon: "help-outline",
    href: "/mypage/faq",
    background: colors.surfaceSubtle,
    color: colors.textMuted,
  },
];

/** 한 줄 칸 수. 글씨를 키우면 이름이 잘리지 않게 줄인다. */
function columnsForFontScale(scale: number) {
  if (scale >= 1.6) return 2;
  return scale >= 1.25 ? 3 : 4;
}

export default function MoreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const androidBottomInset = useAndroidBottomInset();
  const columns = columnsForFontScale(useEffectiveFontScale());
  const name =
    useAuthStore((state) => state.currentUser)?.name?.trim() || "성도";
  const scrollRef = useRef<ScrollView | null>(null);
  useScrollToTop(scrollRef);
  const localBlurTarget = useRef<View | null>(null);
  const blurTarget = useTabBlurTarget() ?? localBlurTarget;

  return (
    <Screen
      scroll={false}
      padded={false}
      applyTopInset={false}
      testID="screen-more"
    >
      <BlurTargetView
        ref={blurTarget}
        style={[styles.root, { paddingTop: insets.top }]}
      >
        <PageScrollView
          ref={scrollRef}
          alwaysBounceVertical={false}
          contentContainerStyle={styles.content}
        >
          <MotionPressable
            accessibilityHint="마이페이지로 이동해요"
            accessibilityLabel={`${name}, 내 정보`}
            accessibilityRole="button"
            onPress={() => router.push("/mypage")}
            style={styles.profile}
            testID="more-open-mypage"
          >
            <Avatar name={name} size={48} seed={name} />
            <View style={styles.profileText}>
              <AppText variant="heading">{name}</AppText>
              <View style={styles.profileLink}>
                <AppText variant="label" tone="muted">
                  내 정보
                </AppText>
                <AppIcon
                  name="chevron-right"
                  size={16}
                  color={colors.textMuted}
                />
              </View>
            </View>
          </MotionPressable>

          <View style={withBottomInset(styles.sheet, androidBottomInset)}>
            <View style={styles.grid}>
              {items.map((item) => (
                <View
                  key={item.key}
                  style={{ width: `${100 / columns}%` }}
                  testID={`more-cell-${item.key}`}
                >
                  <MotionPressable
                    accessibilityLabel={item.label}
                    accessibilityRole="button"
                    onPress={() => router.push(item.href)}
                    style={styles.item}
                    testID={`more-${item.key}`}
                  >
                    <View
                      style={[
                        styles.itemIcon,
                        { backgroundColor: item.background },
                      ]}
                    >
                      <AppIcon name={item.icon} size={28} color={item.color} />
                    </View>
                    <AppText
                      variant="label"
                      numberOfLines={2}
                      style={styles.itemLabel}
                    >
                      {item.label}
                    </AppText>
                  </MotionPressable>
                </View>
              ))}
            </View>
          </View>
        </PageScrollView>
      </BlurTargetView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1 },
  profile: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[3],
    paddingBottom: theme.spacing[5],
  },
  profileText: {
    flex: 1,
    minWidth: 0,
  },
  profileLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  // 흰 판을 화면 끝까지 채운다. 아래는 떠 있는 탭 막대만큼 비운다.
  sheet: {
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    paddingHorizontal: theme.spacing[2],
    paddingTop: theme.spacing[6],
    paddingBottom: 112,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: theme.spacing[5],
  },
  item: {
    alignItems: "center",
    gap: theme.spacing[2],
    paddingHorizontal: theme.spacing[1],
  },
  itemIcon: {
    width: 56,
    height: 56,
    borderRadius: theme.radius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  itemLabel: {
    textAlign: "center",
  },
});
