import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnimatedLogoMark } from "../../src/components/brand/AnimatedLogoMark";
import { Screen } from "../../src/components/layout/Screen";
import {
  AppText,
  Button,
  ConfirmDialog,
  MotionPressable,
} from "../../src/components/ui";
import { theme } from "../../src/constants/theme";
import { useAuth } from "../../src/hooks/useAuth";
import { useCheckApproval } from "../../src/hooks/useMember";

/** 승인 전(또는 거절된) 회원에게만 보인다. 승인되면 AuthRouteNavigator 가 홈을 연다. */
export default function PendingApprovalScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentUser, logout } = useAuth();
  const check = useCheckApproval();
  const [logoutVisible, setLogoutVisible] = useState(false);
  const rejected = currentUser?.approval === "rejected";

  const result = check.isError
    ? "지금은 확인하지 못했어요. 잠시 뒤에 다시 눌러 주세요."
    : check.data?.approval === "pending"
      ? "아직 확인하고 있어요. 조금 뒤에 다시 눌러 주세요."
      : check.data?.approval === "rejected"
        ? "아직 승인되지 않았어요. 교회 사무실에 문의해 주세요."
        : undefined;

  return (
    <Screen
      scroll={false}
      padded={false}
      applyTopInset={false}
      testID="screen-pending-approval"
    >
      <ScrollView
        alwaysBounceVertical={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + theme.spacing[8],
            paddingBottom: insets.bottom + theme.spacing[4],
          },
        ]}
      >
        <View style={styles.message}>
          <AnimatedLogoMark height={48} />
          <AppText
            variant="title"
            accessibilityRole="header"
            style={styles.title}
          >
            {rejected ? "가입이 승인되지 않았어요" : "가입 신청을 받았어요"}
          </AppText>
          <AppText variant="body" tone="muted">
            {rejected
              ? "교회 사무실에 문의해 주세요. 다시 승인되면 바로 쓸 수 있어요."
              : "교회에서 성도 정보를 확인하고 있어요. 확인이 끝나면 앱을 쓸 수 있어요."}
          </AppText>
          {rejected ? null : (
            <AppText variant="body" tone="muted">
              오래 걸리면 교회 사무실에 문의해 주세요.
            </AppText>
          )}
        </View>

        <View style={styles.actions}>
          {result ? (
            <AppText
              variant="label"
              tone={check.isError ? "danger" : "muted"}
              accessibilityLiveRegion="polite"
              style={styles.result}
              testID="pending-approval-result"
            >
              {result}
            </AppText>
          ) : null}
          <Button
            loading={check.isPending}
            disabled={check.isPending}
            onPress={() => check.mutate()}
            testID="pending-approval-check"
          >
            승인됐는지 확인
          </Button>
          {/* 자주 누르지 않는 두 가지는 작은 글자로 나란히 둔다. */}
          <View style={styles.links}>
            <MotionPressable
              accessibilityRole="button"
              onPress={() => setLogoutVisible(true)}
              style={styles.link}
              testID="pending-approval-logout"
            >
              <AppText variant="label" tone="muted">
                로그아웃
              </AppText>
            </MotionPressable>
            <View style={styles.divider} />
            <MotionPressable
              accessibilityRole="button"
              onPress={() => router.push("/pending-approval/withdraw")}
              style={styles.link}
              testID="pending-approval-withdraw"
            >
              <AppText variant="label" tone="muted">
                회원 탈퇴
              </AppText>
            </MotionPressable>
          </View>
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={logoutVisible}
        title="로그아웃할까요?"
        cancelText="취소"
        confirmText="로그아웃"
        onCancel={() => setLogoutVisible(false)}
        onConfirm={() => {
          setLogoutVisible(false);
          // 토큰 삭제가 실패해도 로그인 화면으로는 나간다.
          void logout().catch(() => undefined);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: theme.layout.screenX,
    gap: theme.spacing[8],
  },
  message: {
    flexGrow: 1,
    justifyContent: "center",
    gap: theme.spacing[2],
  },
  title: {
    marginTop: theme.spacing[4],
  },
  actions: {
    gap: theme.spacing[2],
  },
  links: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  link: {
    minHeight: theme.layout.touchTarget,
    justifyContent: "center",
    paddingHorizontal: theme.spacing[4],
  },
  divider: {
    width: 1,
    height: 12,
    backgroundColor: theme.colors.border,
  },
  result: {
    textAlign: "center",
    marginBottom: theme.spacing[1],
  },
});
