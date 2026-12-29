import { AppIcon } from "@/components/ui/app-icon";
import { useRouter, type Href } from "expo-router";
import Constants from "expo-constants";
import { useRef, useState } from "react";
import { BlurTargetView } from "expo-blur";
import { RefreshControl, StyleSheet, View } from "react-native";
import { Screen } from "../../src/components/layout/Screen";
import {
  AppText,
  Avatar,
  Card,
  ConfirmDialog,
  GlassTopBar,
  Skeleton,
  useGlassTopBarScroll,
} from "../../src/components/ui";
import { theme } from "../../src/constants/theme";
import { useAuth } from "../../src/hooks/useAuth";
import { useMemberMe } from "../../src/hooks/useMember";
import { MotionPressable } from "../../src/components/ui/motion";
import { FontSizePicker } from "../../src/components/font-size";
import { PageScrollView } from "../../src/components/ui/no-scroll-edge";
import { usePullRefresh } from "../../src/hooks/usePullRefresh";

type MenuItem = {
  label: string;
  href: Href;
};

/** 더보기에 있는 기도·삶공부는 여기에 다시 두지 않는다. */
const menuSections: readonly { title: string; items: readonly MenuItem[] }[] = [
  {
    title: "내 활동",
    items: [{ label: "활동 내역", href: "/mypage/activity" }],
  },
  {
    title: "계정",
    items: [{ label: "비밀번호 변경", href: "/mypage/password" }],
  },
  {
    title: "도움말",
    items: [
      { label: "자주 묻는 질문", href: "/mypage/faq" },
      { label: "약관 · 정책", href: "/mypage/terms" },
    ],
  },
];

const appVersion = Constants.expoConfig?.version;

export default function MyPageScreen() {
  const router = useRouter();
  const { logout } = useAuth();
  const memberQuery = useMemberMe();
  const member = memberQuery.data;
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const blurTarget = useRef<View | null>(null);
  const pull = usePullRefresh(() => memberQuery.refetch());
  const glass = useGlassTopBarScroll({
    contentPaddingTop: theme.spacing["2"],
  });

  const memberName = member?.name ?? "";
  // 아직 못 받았으면 가짜 이름("사용자") 대신 그대로 알린다.
  const isMemberMissing = !member && !memberQuery.isPending;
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
          <PageScrollView
            {...glass.scrollProps}
            contentContainerStyle={[styles.body, glass.contentStyle]}
            refreshControl={
              <RefreshControl
                refreshing={pull.refreshing}
                onRefresh={pull.onRefresh}
                tintColor={theme.colors.primary}
                colors={[theme.colors.primary]}
                progressViewOffset={glass.progressViewOffset}
              />
            }
          >
            {/* 프로필 줄 전체를 누르면 프로필 수정으로 간다. */}
            <Card
              // "수정" 이 누르는 곳을 알려 줘 화살표는 뺀다.
              chevron={false}
              style={styles.profileCard}
              onPress={() => router.push("/mypage/edit")}
              accessibilityLabel="프로필 수정"
              testID="mypage-profile"
            >
              <Avatar name={memberName} size={48} seed={memberName} />
              <View style={styles.profileText}>
                {member ? (
                  <AppText variant="heading">{memberName}</AppText>
                ) : isMemberMissing ? (
                  <AppText variant="body" weight="semibold">
                    이름을 불러오지 못했어요
                  </AppText>
                ) : (
                  <Skeleton width={96} height={24} />
                )}
                <AppText variant="label" tone="muted">
                  {isMemberMissing
                    ? "아래로 당겨 새로고침해주세요"
                    : churchLabel}
                </AppText>
              </View>
              <View style={styles.editPill}>
                <AppText variant="label" weight="semibold" tone="brand">
                  수정
                </AppText>
              </View>
            </Card>

            {/* 노약자도 바로 찾도록 글씨 크기는 메뉴 목록에 숨기지 않고 그 자리에서 고른다. */}
            <View style={styles.section} testID="mypage-font-size">
              <SectionTitle>글씨 크기</SectionTitle>
              <FontSizePicker
                layout="segment"
                testIDPrefix="mypage-font-size"
              />
            </View>

            {menuSections.map((section) => (
              <View key={section.title} style={styles.section}>
                <SectionTitle>{section.title}</SectionTitle>
                <Card style={styles.menuCard}>
                  {section.items.map((item, index) => (
                    <MenuRow
                      key={item.label}
                      label={item.label}
                      first={index === 0}
                      onPress={() => router.push(item.href)}
                    />
                  ))}
                </Card>
              </View>
            ))}

            <View style={styles.footer}>
              <MotionPressable
                accessibilityRole="button"
                onPress={() => setShowLogoutConfirm(true)}
                style={styles.logout}
                testID="mypage-logout"
              >
                <AppText variant="label" weight="medium" tone="muted">
                  로그아웃
                </AppText>
              </MotionPressable>
              <AppText variant="caption" tone="muted" testID="mypage-version">
                {appVersion ? `열린문커넥트 ${appVersion}` : "열린문커넥트"}
              </AppText>
            </View>
          </PageScrollView>
        </BlurTargetView>
        {/* 탭 머리글처럼 본문이 아래로 지나가며 흐려 보이는 반투명 상단바 */}
        <GlassTopBar
          title="내 정보"
          back
          onBack={() => router.back()}
          blurTarget={blurTarget}
          testID="mypage-top-bar"
        />

        <ConfirmDialog
          visible={showLogoutConfirm}
          title="로그아웃할까요?"
          cancelText="취소"
          confirmText="로그아웃"
          onCancel={() => setShowLogoutConfirm(false)}
          onConfirm={handleConfirmLogout}
        />
      </View>
    </Screen>
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <AppText
      variant="label"
      tone="muted"
      accessibilityRole="header"
      style={styles.sectionTitle}
    >
      {children}
    </AppText>
  );
}

function MenuRow({
  label,
  first,
  onPress,
}: {
  label: string;
  first: boolean;
  onPress: () => void;
}) {
  return (
    <MotionPressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.menuRow, first ? null : styles.menuRowDivider]}
    >
      <AppText variant="body" style={styles.menuLabel}>
        {label}
      </AppText>
      <AppIcon
        name="chevron-right"
        size={20}
        color={theme.colors.borderStrong}
      />
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: {
    paddingHorizontal: theme.layout.screenX,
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
  editPill: {
    justifyContent: "center",
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primarySubtle,
    paddingHorizontal: theme.spacing["3"],
    paddingVertical: theme.spacing["2"],
  },
  section: {
    gap: theme.spacing["2"],
  },
  sectionTitle: {
    paddingHorizontal: theme.spacing["1"],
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
    paddingHorizontal: theme.spacing["5"],
    paddingVertical: theme.spacing["3"],
  },
  menuRowDivider: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  menuLabel: {
    flex: 1,
  },
  footer: {
    alignItems: "center",
  },
  logout: {
    minHeight: theme.layout.touchTarget,
    justifyContent: "center",
    paddingHorizontal: theme.spacing["5"],
  },
});
