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
import { Screen } from "../../src/components/layout/Screen";
import {
  FormFieldHint,
  FormFieldLabel,
} from "../../src/components/mypage/FormField";
import {
  Card,
  ConfirmDialog,
  FLOATING_BOTTOM_BAR_INSET,
  FloatingBottomBar,
  PasswordStrength,
  GlassTopBar,
  Toast,
  useGlassTopBarScroll,
} from "../../src/components/ui";
import { ModalFormTextInput } from "../../src/components/ui/modal-form-layout";
import { theme } from "../../src/constants/theme";
import { useChangePassword } from "../../src/hooks/useMember";
import { SAVING_MESSAGE, useStepForm } from "../../src/hooks/useStepForm";
import { PageScrollView } from "../../src/components/ui/no-scroll-edge";
import { getApiErrorMessage } from "../../src/lib/apiErrorMessage";

/** 가입과 같은 규칙: 8자 이상 + 영문·숫자 조합. */
const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
const RULE_HINT = "영문·숫자 8자 이상";
const RULE_ERROR = "새 비밀번호는 영문·숫자를 섞어 8자 이상으로 써주세요";
/** 변경 토스트가 보일 만큼 기다렸다가 화면을 닫는다. */
const LEAVE_DELAY_MS = 1200;

function PasswordInput({
  value,
  onChangeText,
  placeholder,
  error,
  testID,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  error?: string;
  testID?: string;
}) {
  return (
    <ModalFormTextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      error={error}
      secureTextEntry
      // 비밀번호 칸은 영문 자판으로 연다(iOS 비밀번호 칸은 한글 조합이 막혀 입력되지 않음)
      keyboardType="ascii-capable"
      autoCapitalize="none"
      style={styles.input}
      testID={testID}
    />
  );
}

export default function PasswordChangeScreen() {
  const router = useRouter();
  const changePassword = useChangePassword();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentError, setCurrentError] = useState<string | null>(null);
  const [newError, setNewError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const blurTarget = useRef<View | null>(null);
  const glass = useGlassTopBarScroll();

  const canSubmit =
    currentPassword.length > 0 &&
    newPassword.length > 0 &&
    confirmPassword.length > 0;
  const [changed, setChanged] = useState(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDirty =
    !changed &&
    (currentPassword.length > 0 ||
      newPassword.length > 0 ||
      confirmPassword.length > 0);
  // 쓰던 비밀번호가 있으면 닫기(‹·뒤로·밀어 닫기) 전에 확인 창을 띄운다.
  const form = useStepForm({
    total: 1,
    isDirty,
    busy: changePassword.isPending,
  });

  useEffect(() => {
    return () => {
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
    };
  }, []);

  const handleSubmit = async () => {
    if (!canSubmit || changed || changePassword.isPending) return;

    setCurrentError(null);
    setNewError(null);
    setConfirmError(null);

    if (!PASSWORD_RULE.test(newPassword)) {
      setNewError(RULE_ERROR);
      return;
    }
    if (newPassword !== confirmPassword) {
      setConfirmError("비밀번호가 일치하지 않아요");
      return;
    }

    try {
      await changePassword.mutateAsync({ currentPassword, newPassword });
      setChanged(true);
      leaveTimer.current = setTimeout(
        () => form.leave(() => router.back()),
        LEAVE_DELAY_MS,
      );
    } catch (error: unknown) {
      const err = error as { code?: string; message?: string };
      if (err.code === "MEM006") {
        setCurrentError("현재 비밀번호가 올바르지 않아요");
      } else if (err.code === "MEM007") {
        setNewError(RULE_ERROR);
      } else {
        Alert.alert(
          "비밀번호 변경 실패",
          getApiErrorMessage(
            error,
            {},
            "비밀번호를 바꾸지 못했어요. 다시 시도해주세요.",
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
              <Card>
                <FormFieldLabel required>현재 비밀번호</FormFieldLabel>
                <PasswordInput
                  value={currentPassword}
                  onChangeText={(text) => {
                    setCurrentPassword(text);
                    setCurrentError(null);
                  }}
                  placeholder="현재 비밀번호"
                  error={currentError ?? undefined}
                  testID="password-current"
                />
              </Card>

              <Card>
                <FormFieldLabel required>새 비밀번호</FormFieldLabel>
                <PasswordInput
                  value={newPassword}
                  onChangeText={(text) => {
                    setNewPassword(text);
                    setNewError(null);
                  }}
                  placeholder="새 비밀번호"
                  error={newError ?? undefined}
                  testID="password-new"
                />
                {newPassword.length > 0 ? (
                  <PasswordStrength password={newPassword} />
                ) : null}
                <FormFieldHint>{RULE_HINT}</FormFieldHint>

                <View style={styles.fieldGap} />

                <FormFieldLabel required>새 비밀번호 확인</FormFieldLabel>
                <PasswordInput
                  value={confirmPassword}
                  onChangeText={(text) => {
                    setConfirmPassword(text);
                    setConfirmError(null);
                  }}
                  placeholder="한 번 더 입력"
                  error={confirmError ?? undefined}
                  testID="password-confirm"
                />
              </Card>
            </Pressable>
          </PageScrollView>
        </BlurTargetView>
        <GlassTopBar
          title="비밀번호 변경"
          back
          onBack={form.requestClose}
          blurTarget={blurTarget}
          testID="password-top-bar"
        />
        <FloatingBottomBar
          label="변경하기"
          disabled={!canSubmit || changed}
          loading={changePassword.isPending}
          onPress={() => void handleSubmit()}
          testID="password-change-submit"
        />
        <Toast
          message={
            form.waitingToFinish
              ? SAVING_MESSAGE
              : changed
                ? "비밀번호를 바꿨어요"
                : undefined
          }
          icon={form.waitingToFinish ? "schedule" : "check"}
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
  input: {
    // 카드가 좌우 여백을 주므로 입력 기본 좌우 여백(screenX)은 뺀다.
    marginHorizontal: 0,
  },
  fieldGap: {
    height: theme.spacing["5"],
  },
});
