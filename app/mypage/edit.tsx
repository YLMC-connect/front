import { BlurTargetView } from "expo-blur";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import {
  formatPhoneNumber,
  isValidPhoneDigits,
  phoneDigits,
} from "../../src/components/auth/signup/signupForm";
import { Screen } from "../../src/components/layout/Screen";
import {
  FormFieldHint,
  FormFieldLabel,
} from "../../src/components/mypage/FormField";
import {
  AppText,
  Card,
  ConfirmDialog,
  FLOATING_BOTTOM_BAR_INSET,
  FloatingBottomBar,
  GlassTopBar,
  Toast,
  useGlassTopBarScroll,
} from "../../src/components/ui";
import { ModalFormTextInput } from "../../src/components/ui/modal-form-layout";
import { theme } from "../../src/constants/theme";
import { useMemberMe, useUpdateMemberMe } from "../../src/hooks/useMember";
import { SAVING_MESSAGE, useStepForm } from "../../src/hooks/useStepForm";
import { PageScrollView } from "../../src/components/ui/no-scroll-edge";
import { getApiErrorMessage } from "../../src/lib/apiErrorMessage";

const PHONE_DUP_MESSAGE = "이미 사용 중인 연락처예요";
const PHONE_INVALID_MESSAGE = "010으로 시작하는 연락처를 끝까지 입력해주세요.";

/** 저장 토스트가 보일 만큼 기다렸다가 화면을 닫는다. */
const LEAVE_DELAY_MS = 1200;

export default function EditProfileScreen() {
  const router = useRouter();
  const memberQuery = useMemberMe();
  const member = memberQuery.data;
  const updateMember = useUpdateMemberMe();

  const [phoneInput, setPhoneInput] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const blurTarget = useRef<View | null>(null);
  const glass = useGlassTopBarScroll();

  const phone = phoneInput ?? member?.phone ?? "";
  // 아직 못 받았으면 가짜 이름("사용자") 대신 그대로 알린다.
  const memberName =
    member?.name ||
    (memberQuery.isPending ? "불러오는 중이에요" : "불러오지 못했어요");

  const hasChange =
    phone.trim() !== "" && phone.trim() !== (member?.phone || "");
  const [saved, setSaved] = useState(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 바뀐 연락처가 있으면 닫기(‹·뒤로·밀어 닫기) 전에 확인 창을 띄운다.
  const form = useStepForm({
    total: 1,
    isDirty: hasChange && !saved,
    busy: updateMember.isPending,
  });

  useEffect(() => {
    return () => {
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
    };
  }, []);

  const handleSave = async () => {
    if (!hasChange || saved || updateMember.isPending) return;
    if (!isValidPhoneDigits(phoneDigits(phone))) {
      setPhoneError(PHONE_INVALID_MESSAGE);
      return;
    }
    setPhoneError(null);

    try {
      await updateMember.mutateAsync({ phone: phone.trim() });
      setSaved(true);
      leaveTimer.current = setTimeout(
        () => form.leave(() => router.back()),
        LEAVE_DELAY_MS,
      );
    } catch (error: unknown) {
      const err = error as { code?: string; message?: string };
      if (err.code === "MEM002") {
        setPhoneError(PHONE_DUP_MESSAGE);
      } else {
        Alert.alert(
          "저장 실패",
          getApiErrorMessage(
            error,
            {},
            "저장하지 못했어요. 다시 시도해주세요.",
          ),
        );
      }
    }
  };

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <KeyboardAvoidingView
        // 안드로이드도 padding: 화면 끝까지 그리는 지금은 시스템이 키보드만큼 화면을 줄여 주지 않는다.
        behavior="padding"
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

              {/* 이름은 바꾸는 API 가 없어 입력칸이 아니라 글자로만 보여 준다. 소속 교회는 바꿀 일이 없어 마이페이지 프로필 카드에만 둔다. */}
              <Card variant="view" testID="profile-edit-readonly">
                <AppText variant="label" tone="muted">
                  바꿀 수 없는 정보
                </AppText>
                <ReadonlyRow label="이름" value={memberName} />
                <AppText
                  variant="label"
                  tone="muted"
                  style={styles.readonlyHint}
                >
                  이름을 바꾸려면 교회 사무실에 말씀해주세요.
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
                  <AppText
                    variant="label"
                    tone="muted"
                    weight="regular"
                    style={styles.withdrawText}
                  >
                    회원 탈퇴
                  </AppText>
                </Pressable>
              </View>
            </Pressable>
          </PageScrollView>
        </BlurTargetView>
        <GlassTopBar
          title="프로필 수정"
          back
          onBack={form.requestClose}
          blurTarget={blurTarget}
          testID="profile-edit-top-bar"
        />
        <FloatingBottomBar
          label="저장하기"
          disabled={!hasChange || saved}
          loading={updateMember.isPending}
          onPress={() => void handleSave()}
          testID="profile-edit-save"
        />
        <Toast
          message={
            form.waitingToFinish
              ? SAVING_MESSAGE
              : saved
                ? "프로필을 저장했어요"
                : undefined
          }
          icon={saved ? "check" : "schedule"}
          offset={FLOATING_BOTTOM_BAR_INSET}
        />
        <ConfirmDialog
          visible={form.closeConfirm.visible}
          title="작성 중인 내용이 사라져요"
          message="지금 닫으면 입력한 내용은 저장되지 않아요."
          confirmText="닫기"
          cancelText="계속 쓰기"
          danger
          onCancel={form.closeConfirm.onCancel}
          onConfirm={form.closeConfirm.onConfirm}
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
    textDecorationLine: "underline",
  },
});
