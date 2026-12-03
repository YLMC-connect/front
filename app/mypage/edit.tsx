import { BlurTargetView } from "expo-blur";
import { useRouter } from "expo-router";
import { useState, useRef } from "react";
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { formatPhoneNumber } from "../../src/components/auth/signup/signupForm";
import { Text } from "@/components/ui/text";
import { Screen } from "../../src/components/layout/Screen";
import {
  FormFieldHint,
  FormFieldLabel,
} from "../../src/components/mypage/FormField";
import {
  AppText,
  Card,
  FLOATING_BOTTOM_BAR_INSET,
  FloatingBottomBar,
  GlassTopBar,
  useGlassTopBarScroll,
} from "../../src/components/ui";
import { ModalFormTextInput } from "../../src/components/ui/modal-form-layout";
import { theme } from "../../src/constants/theme";
import { useMemberMe, useUpdateMemberMe } from "../../src/hooks/useMember";
import { PageScrollView } from "../../src/components/ui/no-scroll-edge";

const PHONE_DUP_MESSAGE = "이미 사용 중인 연락처예요";

export default function EditProfileScreen() {
  const router = useRouter();
  const { data: member } = useMemberMe();
  const updateMember = useUpdateMemberMe();

  const [phoneInput, setPhoneInput] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const blurTarget = useRef<View | null>(null);
  const glass = useGlassTopBarScroll();

  const phone = phoneInput ?? member?.phone ?? "";
  const memberName = member?.name || "사용자";
  const churchLabel = member?.department
    ? `열린문교회 · ${member.department}`
    : "열린문교회";

  const hasChange =
    phone.trim() !== "" && phone.trim() !== (member?.phone || "");

  const handleSave = async () => {
    if (!hasChange || updateMember.isPending) return;
    setPhoneError(null);

    try {
      await updateMember.mutateAsync({ phone: phone.trim() });
      Alert.alert("알림", "프로필을 저장했어요.", [
        { text: "확인", onPress: () => router.back() },
      ]);
    } catch (error: unknown) {
      const err = error as { code?: string; message?: string };
      if (err.code === "MEM002") {
        setPhoneError(PHONE_DUP_MESSAGE);
      } else {
        Alert.alert(
          "오류",
          err.message || "저장하지 못했어요. 다시 시도해 주세요.",
        );
      }
    }
  };

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.root}
      >
        <BlurTargetView ref={blurTarget} style={styles.root}>
          <PageScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            {...glass.scrollProps}
            contentContainerStyle={[styles.body, glass.contentStyle]}
          >
            <Pressable
              accessible={false}
              onPress={Keyboard.dismiss}
              style={styles.stack}
            >
              {/* 실제로 바꿀 수 있는 건 연락처 하나라 맨 위에 둔다. */}
              <Card variant="view">
                <FormFieldLabel required>연락처</FormFieldLabel>
                <ModalFormTextInput
                  value={phone}
                  onChangeText={(text) => {
                    setPhoneInput(formatPhoneNumber(text));
                    setPhoneError(null);
                  }}
                  placeholder="010-XXXX-XXXX"
                  keyboardType="phone-pad"
                  error={phoneError ?? undefined}
                  style={styles.input}
                />
                {phoneError ? null : (
                  <FormFieldHint>기도방·소모임 연락에만 쓰여요.</FormFieldHint>
                )}
              </Card>

              {/* 이름·소속은 바꾸는 API 가 없어 입력칸이 아니라 글자로만 보여 준다. */}
              <Card variant="view" testID="profile-edit-readonly">
                <AppText variant="label" tone="muted">
                  바꿀 수 없는 정보
                </AppText>
                <ReadonlyRow label="이름" value={memberName} />
                <View style={styles.divider} />
                <ReadonlyRow label="소속 교회" value={churchLabel} />
                <AppText
                  variant="label"
                  tone="muted"
                  style={styles.readonlyHint}
                >
                  바꾸려면 교회 사무실에 말씀해 주세요.
                </AppText>
              </Card>

              {/* 회원 탈퇴는 저장과 헷갈리지 않게 입력 카드와 떨어진 화면 맨 끝에 작게 둔다. */}
              <View style={styles.spacer} />
              <View style={styles.withdrawWrap}>
                <Pressable
                  accessibilityRole="link"
                  onPress={() => router.push("/mypage/withdraw")}
                  style={styles.withdrawLink}
                  testID="profile-edit-withdraw"
                >
                  <Text style={styles.withdrawText}>회원 탈퇴</Text>
                </Pressable>
              </View>
            </Pressable>
          </PageScrollView>
        </BlurTargetView>
        <GlassTopBar
          title="프로필 수정"
          back
          onBack={() => router.back()}
          blurTarget={blurTarget}
          fadeProgress={glass.fadeProgress}
          testID="profile-edit-top-bar"
        />
        <FloatingBottomBar
          label="저장하기"
          disabled={!hasChange}
          loading={updateMember.isPending}
          onPress={() => void handleSave()}
          testID="profile-edit-save"
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}

function ReadonlyRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.readonlyRow}>
      <AppText variant="body" tone="muted">
        {label}
      </AppText>
      <AppText variant="body" weight="semibold" style={styles.readonlyValue}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  body: {
    flexGrow: 1,
    paddingHorizontal: theme.layout.screenX,
    paddingBottom: FLOATING_BOTTOM_BAR_INSET,
  },
  stack: {
    flexGrow: 1,
    gap: theme.spacing["4"],
  },
  readonlyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing["3"],
    paddingVertical: theme.spacing["3"],
  },
  readonlyValue: {
    flexShrink: 1,
    textAlign: "right",
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
  },
  readonlyHint: {
    marginTop: theme.spacing["1"],
  },
  spacer: {
    flexGrow: 1,
    minHeight: theme.spacing["10"],
  },
  input: {
    // 카드가 좌우 여백을 주므로 입력 기본 좌우 여백(screenX)은 뺀다.
    marginHorizontal: 0,
  },
  withdrawWrap: {
    alignItems: "center",
  },
  withdrawLink: {
    minHeight: theme.layout.touchTarget,
    justifyContent: "center",
    paddingHorizontal: theme.spacing["3"],
  },
  withdrawText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.label.fontSize,
    lineHeight: theme.typography.label.lineHeight,
    textDecorationLine: "underline",
  },
});
