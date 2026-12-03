import { AppIcon } from "@/components/ui/app-icon";
import { useRouter, type Href } from "expo-router";
import { useRef, useState, type ComponentProps } from "react";
import { BlurTargetView } from "expo-blur";
import { useSharedValue } from "react-native-reanimated";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Text } from "@/components/ui/text";
import { Screen } from "../../src/components/layout/Screen";
import {
  AppText,
  Avatar,
  Button,
  Card,
  ConfirmDialog,
  GlassTopBar,
  useGlassTopBarInset,
} from "../../src/components/ui";
import { HEADER_BOTTOM_FADE_HEIGHT } from "../../src/components/ui/screen-header";
import { theme } from "../../src/constants/theme";
import { useAuth } from "../../src/hooks/useAuth";
import { useMemberMe } from "../../src/hooks/useMember";
import { FontSizePicker } from "../../src/components/font-size";

type IconName = ComponentProps<typeof AppIcon>["name"];

type MenuItem = {
  label: string;
  icon: IconName;
  href: Href;
};

/** 내 활동: 가장 자주 여는 세 가지라 3칸 큰 타일로 올린다. */
const activityTiles: readonly (MenuItem & { short: string; testID: string })[] =
  [
    {
      label: "활동 내역",
      short: "활동 내역",
      icon: "history",
      href: "/mypage/activity",
      testID: "mypage-tile-activity",
    },
    {
      label: "중보기도 활동",
      short: "중보기도",
      icon: "hands-pray",
      href: "/mypage/prayer-history",
      testID: "mypage-tile-prayer",
    },
    {
      label: "삶공부 수강 내역",
      short: "삶공부",
      icon: "menu-book",
      href: "/mypage/life-study-history",
      testID: "mypage-tile-life-study",
    },
  ];

/** 나머지 메뉴는 한 목록에 모은다. 로그아웃은 목록과 떨어진 맨 아래 회색 글자 버튼(테두리 없음). */
const menuItems: readonly MenuItem[] = [
  { label: "비밀번호 변경", icon: "verified-user", href: "/mypage/password" },
  { label: "자주 묻는 질문", icon: "help-outline", href: "/mypage/faq" },
  { label: "약관 · 정책", icon: "description", href: "/mypage/terms" },
];

export default function MyPageScreen() {
  const router = useRouter();
  const { logout } = useAuth();
  const memberQuery = useMemberMe();
  const member = memberQuery.data;
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const blurTarget = useRef<View | null>(null);
  const topInset = useGlassTopBarInset() + theme.spacing["2"];
  const fadeProgress = useSharedValue(0);

  const memberName = member?.name || "사용자";
  const churchLabel = member?.department
    ? `열린문교회 · ${member.department}`
    : "열린문교회";

  const handleConfirmLogout = async () => {
    setShowLogoutConfirm(false);
    try {
      await logout();
    } catch (error) {
      // 기기 토큰 삭제가 실패해도 메모리 세션은 비워지므로 로그인 화면으로 보낸다.
      if (__DEV__) console.warn("[mypage] 로그아웃 정리 실패", error);
    } finally {
      router.replace("/login");
    }
  };

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        <BlurTargetView ref={blurTarget} style={styles.root}>
          <ScrollView
            contentContainerStyle={[styles.body, { paddingTop: topInset }]}
            onScroll={(event) =>
              fadeProgress.set(
                Math.min(
                  Math.max(event.nativeEvent.contentOffset.y, 0) /
                    HEADER_BOTTOM_FADE_HEIGHT,
                  1,
                ),
              )
            }
            scrollEventThrottle={16}
            scrollIndicatorInsets={{ top: topInset }}
            refreshControl={
              <RefreshControl
                refreshing={memberQuery.isRefetching}
                onRefresh={() => void memberQuery.refetch()}
                tintColor={theme.colors.primary}
                colors={[theme.colors.primary]}
              />
            }
          >
            {/* 프로필 줄 전체를 누르면 프로필 수정으로 간다. */}
            <Card
              variant="press"
              style={styles.profileCard}
              onPress={() => router.push("/mypage/edit")}
              accessibilityLabel="프로필 수정"
              testID="mypage-profile"
            >
              <Avatar
                name={memberName}
                size={56}
                seed={member?.id || memberName}
              />
              <View style={styles.profileText}>
                <AppText variant="heading">{memberName}</AppText>
                <AppText variant="label" tone="muted">
                  {churchLabel}
                </AppText>
                <AppText variant="label" weight="semibold" tone="brand">
                  프로필 수정
                </AppText>
              </View>
            </Card>

            {/* 노약자도 바로 찾도록 글씨 크기는 맨 위에서 그 자리에서 고른다. */}
            <View style={styles.section} testID="mypage-font-size">
              <Text style={styles.sectionTitle}>글씨 크기</Text>
              <Card style={styles.fontSizeCard}>
                <FontSizePicker testIDPrefix="mypage-font-size" />
              </Card>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>내 활동</Text>
              <View style={styles.tiles}>
                {activityTiles.map((tile) => (
                  <View key={tile.label} style={styles.tileCell}>
                    <Card
                      variant="press"
                      chevron={false}
                      style={styles.tile}
                      onPress={() => router.push(tile.href)}
                      accessibilityLabel={tile.label}
                      testID={tile.testID}
                    >
                      <View style={styles.tileIcon}>
                        <AppIcon
                          name={tile.icon}
                          size={24}
                          color={theme.colors.primaryStrong}
                        />
                      </View>
                      <AppText
                        variant="label"
                        weight="semibold"
                        numberOfLines={2}
                        style={styles.tileLabel}
                      >
                        {tile.short}
                      </AppText>
                    </Card>
                  </View>
                ))}
              </View>
            </View>

            <Card style={styles.menuCard}>
              {menuItems.map((item, index) => (
                <MenuRow
                  key={item.label}
                  item={item}
                  last={index === menuItems.length - 1}
                  onPress={() => router.push(item.href)}
                />
              ))}
            </Card>

            <Button
              variant="secondary"
              onPress={() => setShowLogoutConfirm(true)}
              testID="mypage-logout"
            >
              로그아웃
            </Button>

            <Text style={styles.version}>v 1.0.2 · 열린문커넥트</Text>
          </ScrollView>
        </BlurTargetView>
        {/* 탭 머리글처럼 본문이 아래로 지나가며 흐려 보이는 반투명 상단바 */}
        <GlassTopBar
          title="마이페이지"
          back
          onBack={() => router.back()}
          blurTarget={blurTarget}
          fadeProgress={fadeProgress}
          testID="mypage-top-bar"
        />

        <ConfirmDialog
          visible={showLogoutConfirm}
          title="로그아웃 하시겠어요?"
          cancelText="취소"
          confirmText="로그아웃"
          onCancel={() => setShowLogoutConfirm(false)}
          onConfirm={handleConfirmLogout}
        />
      </View>
    </Screen>
  );
}

function MenuRow({
  item,
  last,
  onPress,
}: {
  item: MenuItem;
  last: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.menuRow, last ? styles.menuRowLast : null]}
    >
      <AppIcon name={item.icon} size={20} color={theme.colors.textMuted} />
      <Text style={styles.menuLabel}>{item.label}</Text>
      <AppIcon
        name="chevron-right"
        size={20}
        color={theme.colors.borderStrong}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing["2"],
    paddingBottom: theme.spacing["8"],
    gap: theme.spacing["5"],
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing["4"],
  },
  profileText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  section: {
    gap: theme.spacing["2"],
  },
  sectionTitle: {
    paddingHorizontal: theme.spacing["1"],
    color: theme.colors.textMuted,
    fontSize: theme.typography.label.fontSize,
    lineHeight: theme.typography.label.lineHeight,
    fontWeight: theme.fontWeight.semibold,
  },
  fontSizeCard: {
    padding: theme.spacing["3"],
  },
  tiles: {
    flexDirection: "row",
    gap: theme.spacing["3"],
  },
  tileCell: {
    flex: 1,
  },
  tile: {
    flexGrow: 1,
    minHeight: 104,
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing["2"],
    paddingHorizontal: theme.spacing["2"],
    paddingVertical: theme.spacing["4"],
  },
  tileIcon: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primarySubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  tileLabel: {
    textAlign: "center",
  },
  menuCard: {
    overflow: "hidden",
    padding: 0,
  },
  menuRow: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing["4"],
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingHorizontal: theme.spacing["5"],
    paddingVertical: theme.spacing["4"],
  },
  menuRowLast: {
    borderBottomWidth: 0,
  },
  menuLabel: {
    flex: 1,
    color: theme.colors.text,
    fontSize: theme.typography.label.fontSize,
    lineHeight: theme.typography.label.lineHeight,
    fontWeight: theme.fontWeight.medium,
  },
  version: {
    paddingVertical: theme.spacing["1"],
    textAlign: "center",
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
  },
});
