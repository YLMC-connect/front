import { BlurTargetView } from "expo-blur";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { Keyboard, Pressable, View } from "react-native";
import { type TermKey, TermsSheet } from "../../src/components/auth/TermsSheet";
import { Screen } from "../../src/components/layout/Screen";
import {
  AppText,
  ConfirmDialog,
  FLOATING_BOTTOM_BAR_INSET,
  FloatingBottomBar,
  MotionEnter,
  MotionFadeIn,
  ProgressBar,
  GlassTopBar,
  Toast,
  useGlassTopBarScroll,
} from "../../src/components/ui";
import { theme } from "../../src/constants/theme";
import { authApiErrorMessages } from "../../src/constants/apiErrorMessages";
import { getApiErrorMessage } from "../../src/lib/apiErrorMessage";
import {
  SignupAccountCard,
  SignupProfileCard,
  SignupTermsCard,
} from "../../src/components/auth/signup/SignupCards";
import { useSignupForm } from "../../src/components/auth/signup/useSignupForm";
import { styles } from "../../src/components/auth/signup/signupStyles";
import { ErrorText } from "../../src/components/ui/error-text";
import { PageScrollView } from "../../src/components/ui/no-scroll-edge";

export default function SignupScreen() {
  const state = useSignupForm();
  const {
    scrollRef,
    allTermsAgreed,
    form,
    signup,
    onSubmit,
    isEmailChecked,
    isCard1Complete,
    isCard2Complete,
    unlockedStep,
  } = state;
  const blurTarget = useRef<View | null>(null);
  const glass = useGlassTopBarScroll({ contentPaddingTop: theme.spacing[5] });
  const [termsSheetKey, setTermsSheetKey] = useState<TermKey | null>(null);
  const openTermsSheet = (key: TermKey) => {
    Keyboard.dismiss();
    setTermsSheetKey(key);
  };

  // 위쪽 가입 진행 막대: 지금 단계 이름과 마친 단계 수
  const signupStepNames = ["계정 정보", "기본 정보", "약관 동의"] as const;
  const doneSteps = [
    isCard1Complete,
    unlockedStep >= 2 && isCard2Complete && isEmailChecked,
    unlockedStep >= 3 && allTermsAgreed,
  ].filter(Boolean).length;
  const currentStep = Math.min(unlockedStep, 3);

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        <BlurTargetView ref={blurTarget} style={styles.root}>
          <PageScrollView
            {...glass.scrollProps}
            ref={scrollRef}
            testID="signup-scroll"
            style={styles.scroll}
            contentContainerStyle={[
              styles.body,
              { flexGrow: 1 },
              glass.contentStyle,
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            <Pressable
              accessible={false}
              onPress={Keyboard.dismiss}
              style={{ flexGrow: 1 }}
            >
              <MotionEnter mode="fadeUp">
                <AppText variant="display">정보를 입력해주세요</AppText>
                <AppText
                  variant="label"
                  tone="muted"
                  weight="regular"
                  style={styles.headerSubtitle}
                >
                  열린문커넥트의 성도로 함께 소통해요
                </AppText>
              </MotionEnter>

              <MotionEnter mode="fadeUp" style={styles.form}>
                {/* 새로 작성할 카드가 위쪽에 추가된다 */}
                {unlockedStep >= 3 ? (
                  <SignupTermsCard form={state} onOpenTerms={openTermsSheet} />
                ) : null}
                {unlockedStep >= 2 ? <SignupProfileCard form={state} /> : null}
                <SignupAccountCard form={state} />
              </MotionEnter>

              {signup.error ? (
                <MotionFadeIn>
                  <ErrorText weight="regular">
                    {getApiErrorMessage(
                      signup.error,
                      authApiErrorMessages,
                      "회원가입을 하지 못했어요. 입력 정보를 확인해주세요.",
                    )}
                  </ErrorText>
                </MotionFadeIn>
              ) : null}
            </Pressable>
          </PageScrollView>
        </BlurTargetView>
        {/* 단계 진행 막대는 상단바와 함께 유리 안에 고정하고, 입력 카드가 그 아래로 지나간다. */}
        <GlassTopBar
          title="회원가입"
          back
          onBack={() => {
            // Web refresh / deep link can open /signup with an empty stack.
            if (router.canGoBack()) {
              form.requestClose();
              return;
            }
            router.replace("/login");
          }}
          blurTarget={blurTarget}
          onLayout={glass.onBarLayout}
          testID="signup-top-bar"
        >
          <ProgressBar
            value={(doneSteps / 3) * 100}
            label={`${currentStep} / 3단계 · ${signupStepNames[currentStep - 1]}`}
            valueText={`${doneSteps}단계 완료`}
            style={styles.progress}
            testID="signup-progress"
          />
        </GlassTopBar>

        <FloatingBottomBar
          disabled={signup.isPending}
          label="회원 가입"
          loading={signup.isPending}
          onPress={onSubmit}
          testID="signup-submit"
        />

        <TermsSheet
          termKey={termsSheetKey}
          onClose={() => setTermsSheetKey(null)}
        />
        <Toast
          message={
            form.waitingToFinish
              ? "가입하고 있어요. 끝날 때까지 잠시만 기다려주세요."
              : undefined
          }
          icon="schedule"
          offset={FLOATING_BOTTOM_BAR_INSET}
        />
        <ConfirmDialog
          visible={form.closeConfirm.visible}
          title="작성 중인 내용이 사라져요"
          message="지금 나가면 입력한 내용은 저장되지 않아요."
          confirmText="나가기"
          cancelText="계속 쓰기"
          danger
          onCancel={form.closeConfirm.onCancel}
          onConfirm={form.closeConfirm.onConfirm}
        />
      </View>
    </Screen>
  );
}
