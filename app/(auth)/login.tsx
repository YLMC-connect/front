import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  type TextInputProps,
  View,
} from "react-native";
import { AppIcon } from "@/components/ui/app-icon";
import { AuthInput } from "../../src/components/auth/auth-input";
import { AnimatedLogoMark } from "../../src/components/brand/AnimatedLogoMark";
import { Button } from "../../src/components/ui/buttons";
import { Checkbox } from "../../src/components/ui/checkbox";
import { Screen } from "../../src/components/layout/Screen";
import {
  AppText,
  InfoBox,
  MotionEnter,
  MotionFadeIn,
  MotionPressable,
  MotionShake,
} from "../../src/components/ui";
import { theme } from "../../src/constants/theme";
import { authApiErrorMessages } from "../../src/constants/apiErrorMessages";
import { useAuth } from "../../src/hooks/useAuth";
import { ApiError } from "../../src/lib/apiClient";
import { getApiErrorMessage } from "../../src/lib/apiErrorMessage";
import { isValidLoginId, sanitizeLoginId } from "../../src/lib/authValidation";
import { useAuthStore } from "../../src/store/authStore";
import type { LoginNotice } from "../../src/types/auth";

type FormValues = {
  id: string;
  password: string;
};

type FormErrors = Partial<Record<keyof FormValues, string>>;
function validateLogin(values: FormValues) {
  const errors: FormErrors = {};
  if (!values.id.trim()) {
    errors.id = "아이디를 입력해주세요.";
  } else if (!isValidLoginId(values.id.trim())) {
    errors.id = "영문 소문자와 숫자만 입력할 수 있어요.";
  }
  if (!values.password.trim()) errors.password = "비밀번호를 입력해주세요.";
  return errors;
}

const loginNotices: Record<
  LoginNotice,
  { title: string; description: string }
> = {
  expired: {
    title: "로그인이 만료됐어요",
    description: "안전을 위해 다시 로그인해주세요.",
  },
  signedUp: {
    title: "가입이 끝났어요",
    description: "만드신 아이디와 비밀번호로 로그인해주세요.",
  },
};

/** 아이디·비밀번호가 틀렸을 때만 확인하라고 한다. 서버 오류까지 비밀번호 탓으로 돌리지 않는다. */
function getLoginErrorMessage(error: unknown) {
  const isWrongCredentials = error instanceof ApiError && error.status === 401;
  return getApiErrorMessage(
    error,
    authApiErrorMessages,
    isWrongCredentials
      ? "아이디 또는 비밀번호를 확인해주세요."
      : "지금은 로그인할 수 없어요. 잠시 후 다시 시도해주세요.",
  );
}

const SAVED_ID_KEY = "ylmc.saved_login_id";
/** 제목 위 로고 높이(pt). */
const LOGO_HEIGHT = 52;

export default function LoginScreen() {
  const { login } = useAuth();
  const loginNotice = useAuthStore((state) => state.loginNotice);
  const [values, setValues] = useState<FormValues>({
    id: "",
    password: "",
  });
  const [rememberId, setRememberId] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [lockedHeight, setLockedHeight] = useState<number | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(SAVED_ID_KEY)
      .then((savedId) => {
        if (savedId) {
          setValues((current) => ({
            ...current,
            id: current.id || savedId,
          }));
          setRememberId(true);
        }
      })
      .catch(() => undefined);
  }, []);

  const isFilled = values.id.length > 0 && values.password.length > 0;
  const isSubmitting = login.isPending;
  const isLoginDimmed = !isFilled;
  const formErrorMessage = login.error ? getLoginErrorMessage(login.error) : "";
  // 로그인 실패 때만 입력창을 흔든다(입력 오류는 흔들지 않음). 실패마다 다시 흔들도록 제출 시각을 쓴다.
  const loginFailureTrigger = login.isError ? login.submittedAt : null;

  const onSubmit = () => {
    const nextErrors = validateLogin(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (rememberId) {
      AsyncStorage.setItem(SAVED_ID_KEY, values.id.trim()).catch(
        () => undefined,
      );
    } else {
      AsyncStorage.removeItem(SAVED_ID_KEY).catch(() => undefined);
    }

    login.mutate(values, {
      onSuccess: () => router.replace("/"),
    });
  };

  return (
    <Screen scroll={false} padded={false}>
      <ScrollView
        testID="login-scroll"
        style={styles.scroll}
        contentContainerStyle={[
          styles.root,
          lockedHeight != null ? { minHeight: lockedHeight } : null,
        ]}
        automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        onLayout={(event) => {
          const nextHeight = event.nativeEvent.layout.height;
          if (nextHeight <= 0) return;
          // 키보드가 높이를 줄여도 가운데 정렬을 다시 계산하지 않는다.
          setLockedHeight((current) => current ?? nextHeight);
        }}
      >
        <Pressable
          accessible={false}
          onPress={Keyboard.dismiss}
          testID="login-content"
          style={styles.content}
        >
          <View style={styles.mainSection}>
            <View style={styles.hero}>
              <MotionEnter mode="fadeUp" style={styles.heroCopy}>
                <View style={styles.logo}>
                  <AnimatedLogoMark height={LOGO_HEIGHT} />
                </View>
                <AppText variant="display" style={styles.title}>
                  {"열린문커넥트에\n오신 것을 환영해요"}
                </AppText>
                <AppText variant="body" tone="primary" style={styles.subtitle}>
                  교회 가족과 함께하는 따뜻한 일상
                </AppText>
              </MotionEnter>
            </View>

            <MotionEnter mode="fadeUp" style={styles.form}>
              {loginNotice ? (
                <InfoBox
                  tone={loginNotice === "signedUp" ? "success" : "info"}
                  title={loginNotices[loginNotice].title}
                  description={loginNotices[loginNotice].description}
                  testID="login-notice"
                />
              ) : null}
              <MotionShake
                testID="login-fields-shake"
                trigger={loginFailureTrigger}
                style={styles.fields}
              >
                <AuthField
                  testID="login-id-input"
                  label="아이디"
                  value={values.id}
                  keyboardType="ascii-capable"
                  autoCapitalize="none"
                  autoCorrect={false}
                  onChangeText={(id) => {
                    const sanitized = sanitizeLoginId(id);
                    setValues((current) => ({ ...current, id: sanitized }));
                    if (errors.id) {
                      setErrors((current) => ({ ...current, id: undefined }));
                    }
                  }}
                  placeholder="아이디를 입력해주세요"
                  error={errors.id}
                />
                <AuthField
                  testID="login-password-input"
                  label="비밀번호"
                  value={values.password}
                  onChangeText={(password) =>
                    setValues((current) => ({ ...current, password }))
                  }
                  placeholder="비밀번호를 입력해주세요"
                  secureTextEntry={!passwordVisible}
                  // 비밀번호 칸은 영문 자판으로 연다(iOS 비밀번호 칸은 한글 조합이 막혀 입력되지 않음)
                  keyboardType="ascii-capable"
                  error={errors.password}
                  trailingIcon={
                    passwordVisible ? "visibility" : "visibility-off"
                  }
                  trailingLabel={
                    passwordVisible ? "비밀번호 숨기기" : "비밀번호 보기"
                  }
                  onTrailingPress={() =>
                    setPasswordVisible((visible) => !visible)
                  }
                />
              </MotionShake>
              <Checkbox
                checked={rememberId}
                onChange={setRememberId}
                label="아이디 저장"
                style={styles.rememberRow}
                testID="login-remember-id"
              />
              {formErrorMessage ? (
                <MotionFadeIn>
                  <AppText
                    variant="label"
                    tone="danger"
                    accessibilityRole="alert"
                    accessibilityLiveRegion="polite"
                  >
                    {formErrorMessage}
                  </AppText>
                </MotionFadeIn>
              ) : null}

              <View style={styles.loginButton}>
                <Button
                  size="lg"
                  disabled={isLoginDimmed}
                  loading={isSubmitting}
                  onPress={onSubmit}
                  testID="login-submit"
                >
                  로그인
                </Button>
              </View>
            </MotionEnter>
          </View>

          <MotionEnter mode="fadeUp" style={styles.footerBlock}>
            <View style={styles.signupCard}>
              <AppText tone="primary" style={styles.signupCardText}>
                열린문커넥트가 처음이신가요?
              </AppText>
              <MotionPressable
                accessibilityRole="link"
                hitSlop={8}
                onPress={() => router.push("/signup")}
                style={styles.signupLink}
              >
                <AppText tone="brand" style={styles.signupLinkText}>
                  회원가입하기
                </AppText>
              </MotionPressable>
            </View>
          </MotionEnter>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

function AuthField({
  testID,
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  error,
  trailingIcon,
  trailingLabel,
  onTrailingPress,
  autoCapitalize,
  autoCorrect,
  keyboardType,
}: {
  testID?: string;
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  error?: string;
  trailingIcon?: "visibility" | "visibility-off";
  trailingLabel?: string;
  onTrailingPress?: () => void;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  autoCorrect?: boolean;
  keyboardType?: TextInputProps["keyboardType"];
}) {
  return (
    <View>
      <AppText variant="label" tone="primary" style={styles.fieldLabel}>
        {label}
      </AppText>
      <AuthInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        secureTextEntry={secureTextEntry}
        hasError={Boolean(error)}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCorrect}
        keyboardType={keyboardType}
        trailing={
          trailingIcon ? (
            <MotionPressable
              accessibilityLabel={trailingLabel}
              accessibilityRole="button"
              hitSlop={8}
              onPress={onTrailingPress}
              style={styles.trailingButton}
            >
              <AppIcon
                name={trailingIcon}
                size={20}
                color={theme.colors.textMuted}
              />
            </MotionPressable>
          ) : null
        }
      />
      {error ? (
        <MotionFadeIn>
          <AppText
            variant="label"
            tone="danger"
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={styles.fieldError}
          >
            {error}
          </AppText>
        </MotionFadeIn>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  root: {
    flexGrow: 1,
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[5],
    paddingBottom: theme.spacing[3],
  },
  content: {
    flexGrow: 1,
    justifyContent: "space-between",
    paddingTop: theme.spacing[8],
    paddingBottom: theme.spacing[6],
  },
  mainSection: {
    gap: theme.spacing[8],
  },
  hero: { alignItems: "flex-start" },
  heroCopy: { alignItems: "flex-start" },
  logo: {
    marginBottom: theme.spacing[4],
  },
  title: {
    letterSpacing: -0.5,
    lineHeight: theme.typography.display.lineHeight,
  },
  subtitle: { marginTop: theme.spacing[2] },
  form: { gap: theme.spacing[5] },
  fields: { gap: theme.spacing[5] },
  footerBlock: {
    marginTop: theme.spacing[8],
  },
  fieldLabel: {
    marginBottom: 8,
  },
  trailingButton: {
    width: 40,
    height: 40,
    marginRight: -10,
    alignItems: "center",
    justifyContent: "center",
  },
  fieldError: { marginTop: 6 },
  rememberRow: {
    alignSelf: "flex-start",
    marginTop: -theme.spacing[2],
  },
  loginButton: {
    marginTop: theme.spacing[2],
  },
  signupCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing[4],
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  signupCardText: {
    fontSize: theme.typography.label.fontSize,
    lineHeight: theme.typography.label.lineHeight,
  },
  signupLink: {
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  signupLinkText: {
    color: theme.colors.primaryStrong,
    fontSize: theme.typography.label.fontSize,
    lineHeight: theme.typography.label.lineHeight,
    fontWeight: theme.fontWeight.semibold,
  },
});
