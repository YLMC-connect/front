import { BlurTargetView } from "expo-blur";
import { AppIcon } from "@/components/ui/app-icon";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  UIManager,
  View,
} from "react-native";
import { TextInput } from "@/components/ui/text";
import Animated, {
  FadeIn,
  LinearTransition,
  useReducedMotion,
} from "react-native-reanimated";
import {
  type TermKey,
  termLabels,
  TermsSheet,
} from "../../src/components/auth/TermsSheet";
import { Screen } from "../../src/components/layout/Screen";
import {
  AppText,
  Button,
  Card,
  CheckboxMark,
  ConfirmDialog,
  FLOATING_BOTTOM_BAR_INSET,
  FloatingBottomBar,
  MotionEnter,
  MotionFadeIn,
  MotionPop,
  motionEasing,
  PasswordStrength,
  ProgressBar,
  GlassTopBar,
  Toast,
  useGlassTopBarScroll,
} from "../../src/components/ui";
import { theme } from "../../src/constants/theme";
import { authApiErrorMessages } from "../../src/constants/apiErrorMessages";
import { useAuth } from "../../src/hooks/useAuth";
import { useStepForm } from "../../src/hooks/useStepForm";
import { SignupCompletedError } from "../../src/services/authAdapter";
import { getApiErrorMessage } from "../../src/lib/apiErrorMessage";
import { isValidLoginId, sanitizeLoginId } from "../../src/lib/authValidation";
import {
  emailPattern,
  formatPhoneNumber,
  isValidPhoneDigits,
  phoneDigits,
  type Availability,
  type FormErrors,
  type FormValues,
  validateSignup,
} from "../../src/components/auth/signup/signupForm";
import {
  Field,
  InlineError,
  SignupInput,
} from "../../src/components/auth/signup/SignupParts";
import { styles } from "../../src/components/auth/signup/signupStyles";
import { PageScrollView } from "../../src/components/ui/no-scroll-edge";

const AUTO_ADVANCE_DEBOUNCE = process.env.NODE_ENV === "test" ? 0 : 500;

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const animateLayout = (reduceMotion: boolean) => {
  if (reduceMotion) return;
  try {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  } catch {
    // 의도된 무시: 레이아웃 애니메이션을 못 쓰는 환경이면 애니메이션 없이 바뀐다.
  }
};

export default function SignupScreen() {
  const { checkAvailability, signup } = useAuth();
  const reduceMotion = useReducedMotion();
  // 새 단계 카드는 목록 첫 등장과 같게: 투명도만 보통(200ms) standard. 동작 줄이기면 바로 보인다.
  const sectionEntering = reduceMotion
    ? undefined
    : FadeIn.duration(theme.motion.duration.base).easing(motionEasing.standard);
  const sectionLayout = reduceMotion
    ? undefined
    : LinearTransition.duration(theme.motion.duration.base).easing(
        motionEasing.standard,
      );

  const scrollRef = useRef<ScrollView>(null);
  const blurTarget = useRef<View | null>(null);
  const glass = useGlassTopBarScroll({ contentPaddingTop: theme.spacing[5] });
  const idInputRef = useRef<TextInput>(null);
  const passwordInputRef = useRef<TextInput>(null);
  const nameInputRef = useRef<TextInput>(null);
  const phoneInputRef = useRef<TextInput>(null);
  const emailInputRef = useRef<TextInput>(null);

  const [values, setValues] = useState<FormValues>({
    id: "",
    password: "",
    passwordConfirm: "",
    userName: "",
    phone: "",
    email: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [idAvailability, setIdAvailability] = useState<Availability | null>(
    null,
  );
  const [emailAvailability, setEmailAvailability] =
    useState<Availability | null>(null);
  const [lastAvailabilityTarget, setLastAvailabilityTarget] = useState<
    "id" | "email" | null
  >(null);

  // Terms state (unchecked by default)
  const [termsSheetKey, setTermsSheetKey] = useState<TermKey | null>(null);
  const openTermsSheet = (key: TermKey) => {
    Keyboard.dismiss();
    setTermsSheetKey(key);
  };
  const [agreedTerms, setAgreedTerms] = useState<{
    tos: boolean;
    privacy: boolean;
  }>({
    tos: false,
    privacy: false,
  });

  // 적은 내용이 있으면 나가기(‹·뒤로·밀어 닫기) 전에 확인 창을 띄운다.
  const form = useStepForm({
    total: 1,
    isDirty:
      Object.values(values).some((value) => value.trim() !== "") ||
      agreedTerms.tos ||
      agreedTerms.privacy,
    busy: signup.isPending,
  });

  const allTermsAgreed = agreedTerms.tos && agreedTerms.privacy;
  const [showTermsError, setShowTermsError] = useState(false);
  // 동의하면 약관 안내를 끈다(다시 풀어도 가입을 누르기 전까지는 다시 띄우지 않는다).
  if (allTermsAgreed && showTermsError) setShowTermsError(false);
  const toggleAllTerms = () => {
    const next = !allTermsAgreed;
    setAgreedTerms({ tos: next, privacy: next });
  };

  const currentIdAvailability =
    idAvailability?.value === values.id.trim()
      ? idAvailability.available
      : null;
  const currentEmailAvailability =
    emailAvailability?.value === values.email.trim()
      ? emailAvailability.available
      : null;

  const setField =
    (field: keyof FormValues) =>
    (value: string): void => {
      let nextValue = value;
      if (field === "phone") {
        nextValue = formatPhoneNumber(value);
        const raw = phoneDigits(nextValue);
        if (raw.length === 11 && raw.startsWith("010")) {
          emailInputRef.current?.focus();
        }
      } else if (field === "id") {
        nextValue = sanitizeLoginId(value);
      }
      setValues((current) => ({
        ...current,
        [field]: nextValue,
        // Keep password and passwordConfirm in sync automatically
        ...(field === "password" ? { passwordConfirm: nextValue } : {}),
      }));
      setErrors((current) =>
        current[field] ? { ...current, [field]: undefined } : current,
      );
      if (field === "id" || field === "email") {
        if (field === "id") setIdAvailability(null);
        if (field === "email") setEmailAvailability(null);
        setLastAvailabilityTarget(null);
        checkAvailability.reset();
      }
    };

  const onCheckAvailability = (target: "id" | "email") => {
    const value = values[target].trim();
    if (target === "id") {
      if (value.length < 3) {
        setErrors((current) => ({
          ...current,
          id: "아이디는 3자 이상 입력해주세요.",
        }));
        return;
      }
      if (!isValidLoginId(value)) {
        setErrors((current) => ({
          ...current,
          id: "영문 소문자와 숫자만 입력할 수 있어요.",
        }));
        return;
      }
    }
    if (target === "email" && !emailPattern.test(value)) {
      setErrors((current) => ({
        ...current,
        email: "이메일 형식이 올바르지 않아요.",
      }));
      return;
    }

    setErrors((current) => ({ ...current, [target]: undefined }));
    setLastAvailabilityTarget(target);
    checkAvailability.mutate(
      { searchType: target, searchValue: value },
      {
        onSuccess: ({ available }) => {
          const result = { value, available };
          if (target === "id") setIdAvailability(result);
          else setEmailAvailability(result);
        },
        // 가입을 눌러 다시 확인할 때 적어 둔 "확인하고 있어요"를 지우고 결과를 보인다.
        onSettled: () =>
          setErrors((current) => ({ ...current, [target]: undefined })),
      },
    );
  };

  const onIdBlur = () => {
    const trimmed = values.id.trim();
    if (
      trimmed.length >= 3 &&
      isValidLoginId(trimmed) &&
      currentIdAvailability === null
    ) {
      onCheckAvailability("id");
    }
  };

  const onEmailBlur = () => {
    const trimmed = values.email.trim();
    if (emailPattern.test(trimmed) && currentEmailAvailability === null) {
      onCheckAvailability("email");
    }
  };

  const onNameBlur = () => {
    const trimmed = values.userName.trim();
    if (trimmed.length > 0) {
      if (!/^[가-힣]+$/.test(trimmed)) {
        setErrors((current) => ({
          ...current,
          userName: "이름은 한글만 입력할 수 있어요.",
        }));
      } else if (trimmed.length < 2) {
        setErrors((current) => ({
          ...current,
          userName: "이름을 2자 이상 입력해주세요.",
        }));
      } else if (trimmed.length > 10) {
        setErrors((current) => ({
          ...current,
          userName: "이름은 10자 이하로 입력해주세요.",
        }));
      }
    }
  };

  const onPhoneBlur = () => {
    const raw = phoneDigits(values.phone);
    if (raw.length > 0) {
      if (!raw.startsWith("010")) {
        setErrors((current) => ({
          ...current,
          phone: "연락처는 010으로 시작해야 해요.",
        }));
      } else if (raw.length < 10) {
        setErrors((current) => ({
          ...current,
          phone: "연락처는 10~11자리로 입력해주세요.",
        }));
      }
    }
  };

  // 가입 버튼은 늘 눌린다. 빠진 것이 있으면 단계 순서대로 첫 칸으로 데려가 칸 아래에 이유를 적는다
  // (흐린 버튼은 왜 못 누르는지 알려 주지 않아 막히기 쉽다).
  const onSubmit = () => {
    const nextErrors = validateSignup(values);
    // 중복 확인은 칸을 벗어날 때 저절로 된다. 그때 실패했으면 따로 누를 버튼이 없으므로 여기서 다시 확인한다.
    const recheckTarget =
      !nextErrors.id && currentIdAvailability === null
        ? "id"
        : !nextErrors.email && currentEmailAvailability === null
          ? "email"
          : null;
    if (!nextErrors.id && currentIdAvailability !== true) {
      nextErrors.id =
        currentIdAvailability === false
          ? "이미 사용 중인 아이디예요"
          : "아이디를 확인하고 있어요. 확인되면 다시 눌러주세요.";
    }
    if (
      !nextErrors.password &&
      !(/[a-zA-Z]/.test(values.password) && /\d/.test(values.password))
    ) {
      nextErrors.password = "비밀번호는 영문과 숫자를 함께 넣어주세요.";
    }
    if (!nextErrors.email && currentEmailAvailability !== true) {
      nextErrors.email =
        currentEmailAvailability === false
          ? "이미 사용 중인 이메일이에요"
          : "이메일을 확인하고 있어요. 확인되면 다시 눌러주세요.";
    }

    if (recheckTarget) onCheckAvailability(recheckTarget);

    if (nextErrors.id || nextErrors.password) {
      setErrors({ id: nextErrors.id, password: nextErrors.password });
      (nextErrors.id ? idInputRef : passwordInputRef).current?.focus();
      return;
    }
    if (nextErrors.userName || nextErrors.phone || nextErrors.email) {
      setErrors({
        userName: nextErrors.userName,
        phone: nextErrors.phone,
        email: nextErrors.email,
      });
      setUnlockedStep((step) => Math.max(step, 2));
      const target = nextErrors.userName
        ? nameInputRef
        : nextErrors.phone
          ? phoneInputRef
          : emailInputRef;
      // 기본 정보 카드가 방금 열렸으면 그려진 뒤에 옮긴다
      setTimeout(() => target.current?.focus(), 250);
      return;
    }
    setErrors({});
    if (!allTermsAgreed) {
      setShowTermsError(true);
      setUnlockedStep(3);
      Keyboard.dismiss();
      scrollRef.current?.scrollTo({ y: 0, animated: !reduceMotion });
      return;
    }

    const { passwordConfirm: _passwordConfirm, ...signupInput } = values;

    signup.mutate(signupInput, {
      onSuccess: () => form.leave(() => router.replace("/")),
      onError: (error) => {
        // 계정은 만들어졌다. 여기 두면 다시 가입하다 "이미 사용 중"에 막히므로 로그인 화면에서 이어 가게 한다.
        if (error instanceof SignupCompletedError)
          form.leave(() => router.replace("/login"));
      },
    });
  };

  const availabilityErrorMessage = checkAvailability.error
    ? getApiErrorMessage(
        checkAvailability.error,
        authApiErrorMessages,
        "중복 확인을 하지 못했어요. 잠시 후 다시 시도해주세요.",
      )
    : undefined;
  const idErrorMessage =
    errors.id ??
    (lastAvailabilityTarget === "id" ? availabilityErrorMessage : undefined) ??
    (currentIdAvailability === false ? "이미 사용 중인 아이디예요" : undefined);
  const emailErrorMessage =
    errors.email ??
    (lastAvailabilityTarget === "email"
      ? availabilityErrorMessage
      : undefined) ??
    (currentEmailAvailability === false
      ? "이미 사용 중인 이메일이에요"
      : undefined);
  const passwordErrorMessage = errors.password;

  // Realtime password criteria
  const hasMinLength = values.password.length >= 8;
  const hasAlphaNumeric =
    /[a-zA-Z]/.test(values.password) && /\d/.test(values.password);

  // Progressive card unlock conditions
  const isCard1Complete = Boolean(
    values.id.trim().length >= 3 &&
    isValidLoginId(values.id.trim()) &&
    currentIdAvailability === true &&
    hasMinLength &&
    hasAlphaNumeric &&
    !errors.password,
  );

  // Realtime member info criteria
  const trimmedName = values.userName.trim();
  const hasNameLength = trimmedName.length >= 2 && trimmedName.length <= 10;
  const isKoreanOnly = trimmedName.length > 0 && /^[가-힣]+$/.test(trimmedName);
  const isNameValid = hasNameLength && isKoreanOnly;
  const nameErrorMessage = errors.userName;

  const rawPhoneDigits = phoneDigits(values.phone);
  const isPhoneValid = isValidPhoneDigits(rawPhoneDigits);
  // 연락처는 선택: 비워 두거나, 적었다면 형식이 맞아야 다음 단계로 간다
  const isPhoneOk = rawPhoneDigits.length === 0 || isPhoneValid;
  const phoneErrorMessage = errors.phone;

  const trimmedEmail = values.email.trim();
  const hasValidEmailFormat = emailPattern.test(trimmedEmail);
  const isEmailChecked = currentEmailAvailability === true;

  const isCard2Complete = Boolean(
    isNameValid &&
    !nameErrorMessage &&
    isPhoneOk &&
    !phoneErrorMessage &&
    hasValidEmailFormat &&
    currentEmailAvailability !== false &&
    !errors.userName &&
    !errors.phone &&
    !errors.email,
  );

  const [unlockedStep, setUnlockedStep] = useState<number>(() => {
    if (isCard1Complete && isCard2Complete) return 3;
    if (isCard1Complete) return 2;
    return 1;
  });

  // 위쪽 가입 진행 막대: 지금 단계 이름과 마친 단계 수
  const signupStepNames = ["계정 정보", "기본 정보", "약관 동의"] as const;
  const doneSteps = [
    isCard1Complete,
    unlockedStep >= 2 && isCard2Complete && isEmailChecked,
    unlockedStep >= 3 && allTermsAgreed,
  ].filter(Boolean).length;
  const currentStep = Math.min(unlockedStep, 3);

  if (AUTO_ADVANCE_DEBOUNCE === 0) {
    if (isCard1Complete && unlockedStep < 2) {
      setUnlockedStep(2);
    } else if (unlockedStep >= 2 && isCard2Complete && unlockedStep < 3) {
      setUnlockedStep(3);
    }
  }

  // Test-only immediate focus when AUTO_ADVANCE_DEBOUNCE === 0
  useEffect(() => {
    if (AUTO_ADVANCE_DEBOUNCE === 0 && isCard1Complete && unlockedStep < 2) {
      nameInputRef.current?.focus();
    }
  }, [isCard1Complete, unlockedStep]);

  // Auto-advance to Step 3 when Card 2 is completed and email availability is verified
  useEffect(() => {
    if (
      AUTO_ADVANCE_DEBOUNCE > 0 &&
      unlockedStep >= 2 &&
      isCard2Complete &&
      currentEmailAvailability === true &&
      unlockedStep < 3
    ) {
      const timer = setTimeout(() => {
        animateLayout(reduceMotion);
        setUnlockedStep(3);
        Keyboard.dismiss();
        scrollRef.current?.scrollTo({ y: 0, animated: !reduceMotion });
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [unlockedStep, isCard2Complete, currentEmailAvailability, reduceMotion]);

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
                {/* 섹션 3: 약관 동의 (새로 작성할 카드가 위쪽에 추가) */}
                {unlockedStep >= 3 ? (
                  <Animated.View
                    entering={sectionEntering}
                    layout={sectionLayout}
                    style={styles.termsCard}
                  >
                    <View style={styles.sectionHeader}>
                      <View style={styles.sectionBadge}>
                        <AppText variant="caption" tone="brand" weight="bold">
                          3
                        </AppText>
                      </View>
                      <AppText variant="body" weight="semibold">
                        약관 동의
                      </AppText>
                    </View>

                    {/* 맨 위 전체 동의 강조 카드: 카드 전체가 체크 칸 */}
                    <Card variant="accent" style={styles.termsAllCard}>
                      <Pressable
                        testID="signup-terms-all"
                        accessibilityRole="checkbox"
                        accessibilityLabel="전체 동의하기"
                        accessibilityState={{ checked: allTermsAgreed }}
                        onPress={toggleAllTerms}
                        style={styles.termsAllRow}
                      >
                        <CheckboxMark checked={allTermsAgreed} />
                        <AppText variant="body" weight="bold">
                          전체 동의하기
                        </AppText>
                      </Pressable>
                    </Card>

                    <AppText
                      variant="label"
                      tone="muted"
                      weight="semibold"
                      style={styles.termsGroupTitle}
                    >
                      꼭 동의해야 해요
                    </AppText>
                    <View style={styles.termsList}>
                      {(["tos", "privacy"] as const).map((key) => (
                        <View key={key} style={styles.termsRow}>
                          <Pressable
                            testID={`signup-terms-${key}`}
                            accessibilityRole="checkbox"
                            accessibilityLabel={`필수 ${termLabels[key]} 동의`}
                            accessibilityState={{ checked: agreedTerms[key] }}
                            onPress={() =>
                              setAgreedTerms((prev) => ({
                                ...prev,
                                [key]: !prev[key],
                              }))
                            }
                            style={styles.termsCheckWrap}
                          >
                            <CheckboxMark checked={agreedTerms[key]} />
                            <AppText
                              variant="body"
                              style={styles.termsItemText}
                            >
                              {termLabels[key]}
                            </AppText>
                          </Pressable>
                          <Button
                            variant="text"
                            accessibilityLabel={`${termLabels[key]} 전문 보기`}
                            onPress={() => openTermsSheet(key)}
                            testID={`signup-terms-${key}-view`}
                          >
                            전문 보기
                          </Button>
                        </View>
                      ))}
                    </View>
                    {showTermsError && !allTermsAgreed ? (
                      <InlineError>필수 약관에 동의해주세요.</InlineError>
                    ) : null}
                  </Animated.View>
                ) : null}

                {/* 섹션 2: 기본 정보 (새로 작성할 카드가 위쪽에 추가) */}
                {unlockedStep >= 2 ? (
                  <Animated.View
                    entering={sectionEntering}
                    layout={sectionLayout}
                    style={styles.sectionCard}
                  >
                    <View style={styles.sectionHeader}>
                      <View style={styles.sectionBadge}>
                        <AppText variant="caption" tone="brand" weight="bold">
                          2
                        </AppText>
                      </View>
                      <AppText variant="body" weight="semibold">
                        기본 정보
                      </AppText>
                    </View>

                    <Field label="이름">
                      <SignupInput
                        ref={nameInputRef}
                        testID="signup-name-input"
                        value={values.userName}
                        onChangeText={setField("userName")}
                        onBlur={onNameBlur}
                        placeholder="실명을 입력해주세요"
                        autoComplete="name"
                        textContentType="name"
                        returnKeyType="next"
                        onSubmitEditing={() => {
                          onNameBlur();
                          phoneInputRef.current?.focus();
                        }}
                        hasError={Boolean(nameErrorMessage)}
                        trailing={
                          isNameValid ? (
                            <MotionPop>
                              <AppIcon
                                name="check-circle"
                                size={18}
                                color={theme.colors.successIcon}
                              />
                            </MotionPop>
                          ) : null
                        }
                      />

                      <InlineError>{nameErrorMessage}</InlineError>
                    </Field>

                    <Field label="연락처 (선택)">
                      <SignupInput
                        ref={phoneInputRef}
                        testID="signup-phone-input"
                        value={values.phone}
                        onChangeText={setField("phone")}
                        onBlur={onPhoneBlur}
                        placeholder="010-XXXX-XXXX"
                        keyboardType="phone-pad"
                        autoComplete="tel"
                        textContentType="telephoneNumber"
                        returnKeyType="next"
                        onSubmitEditing={() => {
                          onPhoneBlur();
                          emailInputRef.current?.focus();
                        }}
                        hasError={Boolean(phoneErrorMessage)}
                        trailing={
                          isPhoneValid ? (
                            <MotionPop>
                              <AppIcon
                                name="check-circle"
                                size={18}
                                color={theme.colors.successIcon}
                              />
                            </MotionPop>
                          ) : null
                        }
                      />

                      <InlineError>{phoneErrorMessage}</InlineError>
                    </Field>

                    <Field label="이메일">
                      <SignupInput
                        ref={emailInputRef}
                        testID="signup-email-input"
                        value={values.email}
                        onChangeText={setField("email")}
                        placeholder="이메일 주소"
                        keyboardType="email-address"
                        autoComplete="email"
                        textContentType="emailAddress"
                        autoCapitalize="none"
                        returnKeyType="done"
                        onBlur={onEmailBlur}
                        onSubmitEditing={() => {
                          emailInputRef.current?.blur();
                          onEmailBlur();
                          if (isCard2Complete) {
                            animateLayout(reduceMotion);
                            setUnlockedStep((prev) => Math.max(prev, 3));
                            scrollRef.current?.scrollTo({
                              y: 0,
                              animated: !reduceMotion,
                            });
                          }
                        }}
                        hasError={Boolean(emailErrorMessage)}
                        trailing={
                          checkAvailability.isPending &&
                          lastAvailabilityTarget === "email" ? (
                            <ActivityIndicator
                              size="small"
                              color={theme.colors.primaryStrong}
                            />
                          ) : currentEmailAvailability === true ? (
                            <MotionPop>
                              <AppIcon
                                name="check-circle"
                                size={18}
                                color={theme.colors.successIcon}
                              />
                            </MotionPop>
                          ) : null
                        }
                      />

                      {/* Realtime email criteria feedback */}
                      <View style={styles.passwordRulesRow}>
                        <View
                          accessible
                          accessibilityLabel={`이메일 형식 ${hasValidEmailFormat ? "충족" : "미충족"}`}
                          style={styles.ruleItem}
                        >
                          <AppIcon
                            name={hasValidEmailFormat ? "check" : "circle"}
                            size={12}
                            color={
                              hasValidEmailFormat
                                ? theme.colors.primaryStrong
                                : theme.colors.textMuted
                            }
                          />
                          <AppText
                            variant="caption"
                            tone={hasValidEmailFormat ? "brand" : "muted"}
                            weight={hasValidEmailFormat ? "bold" : "medium"}
                          >
                            이메일 형식
                          </AppText>
                        </View>
                        <View
                          accessible
                          accessibilityLabel={`중복 확인 ${isEmailChecked ? "완료" : "미완료"}`}
                          style={styles.ruleItem}
                        >
                          <AppIcon
                            name={isEmailChecked ? "check" : "circle"}
                            size={12}
                            color={
                              isEmailChecked
                                ? theme.colors.primaryStrong
                                : theme.colors.textMuted
                            }
                          />
                          <AppText
                            variant="caption"
                            tone={isEmailChecked ? "brand" : "muted"}
                            weight={isEmailChecked ? "bold" : "medium"}
                          >
                            중복 확인 완료
                          </AppText>
                        </View>
                      </View>

                      {/* Invisible trigger for automated tests and scripts */}
                      <Pressable
                        testID="signup-check-email"
                        accessibilityRole="button"
                        accessibilityLabel="이메일 중복 확인"
                        onPress={() => onCheckAvailability("email")}
                        style={styles.hiddenTrigger}
                      />
                      <InlineError>{emailErrorMessage}</InlineError>
                      {currentEmailAvailability === true ? (
                        <MotionPop>
                          <View style={styles.successRow}>
                            <AppIcon
                              name="check-circle"
                              size={14}
                              color={theme.colors.successIcon}
                            />
                            <AppText
                              variant="caption"
                              tone="success"
                              style={styles.successHint}
                            >
                              사용할 수 있는 이메일이에요
                            </AppText>
                          </View>
                        </MotionPop>
                      ) : null}
                    </Field>
                  </Animated.View>
                ) : null}

                {/* 섹션 1: 계정 정보 (최하단) */}
                <Animated.View
                  layout={sectionLayout}
                  style={styles.sectionCard}
                >
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionBadge}>
                      <AppText variant="caption" tone="brand" weight="bold">
                        1
                      </AppText>
                    </View>
                    <AppText variant="body" weight="semibold">
                      계정 정보
                    </AppText>
                  </View>

                  <Field label="아이디">
                    <SignupInput
                      ref={idInputRef}
                      testID="signup-id-input"
                      value={values.id}
                      keyboardType="ascii-capable"
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="username"
                      textContentType="username"
                      returnKeyType="next"
                      onSubmitEditing={() => passwordInputRef.current?.focus()}
                      onBlur={onIdBlur}
                      onChangeText={setField("id")}
                      placeholder="아이디"
                      hasError={Boolean(idErrorMessage)}
                      trailing={
                        checkAvailability.isPending &&
                        lastAvailabilityTarget === "id" ? (
                          <ActivityIndicator
                            size="small"
                            color={theme.colors.primaryStrong}
                          />
                        ) : currentIdAvailability === true ? (
                          <MotionPop>
                            <AppIcon
                              name="check-circle"
                              size={18}
                              color={theme.colors.successIcon}
                            />
                          </MotionPop>
                        ) : null
                      }
                    />
                    {/* Invisible trigger for automated tests and scripts */}
                    <Pressable
                      testID="signup-check-id"
                      accessibilityRole="button"
                      accessibilityLabel="중복 확인"
                      onPress={() => onCheckAvailability("id")}
                      style={styles.hiddenTrigger}
                    />
                    <InlineError>{idErrorMessage}</InlineError>
                    {currentIdAvailability === true ? (
                      <MotionPop>
                        <View style={styles.successRow}>
                          <AppIcon
                            name="check-circle"
                            size={14}
                            color={theme.colors.successIcon}
                          />
                          <AppText
                            variant="caption"
                            tone="success"
                            style={styles.successHint}
                          >
                            사용할 수 있는 아이디예요
                          </AppText>
                        </View>
                      </MotionPop>
                    ) : null}
                  </Field>

                  <Field label="비밀번호">
                    <SignupInput
                      ref={passwordInputRef}
                      testID="signup-password-input"
                      value={values.password}
                      onChangeText={setField("password")}
                      placeholder="비밀번호 입력"
                      secureTextEntry
                      autoComplete="new-password"
                      textContentType="newPassword"
                      returnKeyType="next"
                      onBlur={() => {
                        if (isCard1Complete && unlockedStep < 2) {
                          animateLayout(reduceMotion);
                          setUnlockedStep(2);
                          scrollRef.current?.scrollTo({
                            y: 0,
                            animated: !reduceMotion,
                          });
                        }
                      }}
                      onSubmitEditing={() => {
                        if (isCard1Complete) {
                          animateLayout(reduceMotion);
                          setUnlockedStep((prev) => Math.max(prev, 2));
                          scrollRef.current?.scrollTo({
                            y: 0,
                            animated: !reduceMotion,
                          });
                          setTimeout(() => nameInputRef.current?.focus(), 250);
                        } else if (nameInputRef.current) {
                          nameInputRef.current.focus();
                        }
                      }}
                      hasError={Boolean(errors.password)}
                    />

                    {values.password.length > 0 ? (
                      <PasswordStrength password={values.password} />
                    ) : null}

                    {/* Realtime password criteria feedback */}
                    <View style={styles.passwordRulesRow}>
                      <View style={styles.ruleItem}>
                        <AppIcon
                          name={hasMinLength ? "check" : "circle"}
                          size={12}
                          color={
                            hasMinLength
                              ? theme.colors.primaryStrong
                              : theme.colors.textMuted
                          }
                        />
                        <AppText
                          variant="caption"
                          tone={hasMinLength ? "brand" : "muted"}
                          weight={hasMinLength ? "bold" : "medium"}
                        >
                          8자 이상
                        </AppText>
                      </View>
                      <View style={styles.ruleItem}>
                        <AppIcon
                          name={hasAlphaNumeric ? "check" : "circle"}
                          size={12}
                          color={
                            hasAlphaNumeric
                              ? theme.colors.primaryStrong
                              : theme.colors.textMuted
                          }
                        />
                        <AppText
                          variant="caption"
                          tone={hasAlphaNumeric ? "brand" : "muted"}
                          weight={hasAlphaNumeric ? "bold" : "medium"}
                        >
                          영문·숫자 조합
                        </AppText>
                      </View>
                    </View>

                    {errors.password ? (
                      <InlineError>{passwordErrorMessage}</InlineError>
                    ) : null}
                  </Field>
                </Animated.View>
              </MotionEnter>

              {signup.error ? (
                <MotionFadeIn>
                  <AppText variant="label" tone="danger" weight="regular">
                    {getApiErrorMessage(
                      signup.error,
                      authApiErrorMessages,
                      "회원가입을 하지 못했어요. 입력 정보를 확인해주세요.",
                    )}
                  </AppText>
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
