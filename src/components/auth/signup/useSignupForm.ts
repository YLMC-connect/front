import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  LayoutAnimation,
  Platform,
  type ScrollView,
  UIManager,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import type { TextInput } from "@/components/ui/text";
import { authApiErrorMessages } from "@/constants/apiErrorMessages";
import { useAuth } from "@/hooks/useAuth";
import { useStepForm } from "@/hooks/useStepForm";
import { getApiErrorMessage } from "@/lib/apiErrorMessage";
import { isValidLoginId, sanitizeLoginId } from "@/lib/authValidation";
import { homeHrefFor } from "@/lib/memberApproval";
import { SignupCompletedError } from "@/services/authAdapter";
import {
  emailPattern,
  formatPhoneNumber,
  isValidPhoneDigits,
  phoneDigits,
  type Availability,
  type FormErrors,
  type FormValues,
  validateSignup,
} from "./signupForm";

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

/** 가입 화면의 입력값·중복 확인·단계 열기·제출. 카드들은 이 상태를 받아 그리기만 한다. */
export function useSignupForm() {
  const { checkAvailability, signup } = useAuth();
  const reduceMotion = useReducedMotion();
  const scrollRef = useRef<ScrollView>(null);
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
      onSuccess: (session) =>
        form.leave(() => router.replace(homeHrefFor(session.member))),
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

  /** 다음 단계 카드를 열고, 새 카드가 있는 맨 위로 옮긴다. */
  const unlockStep = (step: number) => {
    animateLayout(reduceMotion);
    setUnlockedStep((current) => Math.max(current, step));
    scrollRef.current?.scrollTo({ y: 0, animated: !reduceMotion });
  };

  return {
    scrollRef,
    idInputRef,
    passwordInputRef,
    nameInputRef,
    phoneInputRef,
    emailInputRef,
    values,
    errors,
    agreedTerms,
    setAgreedTerms,
    allTermsAgreed,
    toggleAllTerms,
    showTermsError,
    form,
    signup,
    checkAvailability,
    lastAvailabilityTarget,
    currentIdAvailability,
    currentEmailAvailability,
    setField,
    onCheckAvailability,
    onIdBlur,
    onEmailBlur,
    onNameBlur,
    onPhoneBlur,
    onSubmit,
    idErrorMessage,
    emailErrorMessage,
    passwordErrorMessage,
    nameErrorMessage,
    phoneErrorMessage,
    hasMinLength,
    hasAlphaNumeric,
    isNameValid,
    isPhoneValid,
    hasValidEmailFormat,
    isEmailChecked,
    isCard1Complete,
    isCard2Complete,
    unlockedStep,
    unlockStep,
  };
}

export type SignupFormState = ReturnType<typeof useSignupForm>;
