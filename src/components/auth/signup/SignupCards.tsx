import { AppIcon } from "@/components/ui/app-icon";
import { ActivityIndicator, Pressable, View } from "react-native";
import Animated, {
  FadeIn,
  LinearTransition,
  useReducedMotion,
} from "react-native-reanimated";
import { type TermKey, termLabels } from "@/components/auth/TermsSheet";
import {
  AppText,
  Button,
  Card,
  CheckboxMark,
  MotionPop,
  motionEasing,
  PasswordStrength,
} from "@/components/ui";
import { theme } from "@/constants/theme";
import { Field, InlineError, SignupInput } from "./SignupParts";
import { styles } from "./signupStyles";
import type { SignupFormState } from "./useSignupForm";

/** 새 단계 카드는 목록 첫 등장과 같게: 투명도만 보통(200ms) standard. 동작 줄이기면 바로 보인다. */
function useSectionMotion() {
  if (useReducedMotion()) return {};
  const duration = theme.motion.duration.base;
  return {
    entering: FadeIn.duration(duration).easing(motionEasing.standard),
    layout: LinearTransition.duration(duration).easing(motionEasing.standard),
  };
}

/** 3단계: 약관 동의 */
export function SignupTermsCard({
  form,
  onOpenTerms,
}: {
  form: SignupFormState;
  onOpenTerms: (key: TermKey) => void;
}) {
  const section = useSectionMotion();
  const {
    agreedTerms,
    setAgreedTerms,
    allTermsAgreed,
    toggleAllTerms,
    showTermsError,
  } = form;
  return (
    <Animated.View
      entering={section.entering}
      layout={section.layout}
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
              <AppText variant="body" style={styles.termsItemText}>
                {termLabels[key]}
              </AppText>
            </Pressable>
            <Button
              variant="text"
              accessibilityLabel={`${termLabels[key]} 전문 보기`}
              onPress={() => onOpenTerms(key)}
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
  );
}

/** 2단계: 이름·연락처·이메일 */
export function SignupProfileCard({ form }: { form: SignupFormState }) {
  const section = useSectionMotion();
  const {
    nameInputRef,
    phoneInputRef,
    emailInputRef,
    values,
    checkAvailability,
    lastAvailabilityTarget,
    currentEmailAvailability,
    setField,
    onCheckAvailability,
    onEmailBlur,
    onNameBlur,
    onPhoneBlur,
    emailErrorMessage,
    nameErrorMessage,
    phoneErrorMessage,
    isNameValid,
    isPhoneValid,
    hasValidEmailFormat,
    isEmailChecked,
    isCard2Complete,
    unlockStep,
  } = form;
  return (
    <Animated.View
      entering={section.entering}
      layout={section.layout}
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
              unlockStep(3);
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
  );
}

/** 1단계: 아이디·비밀번호 */
export function SignupAccountCard({ form }: { form: SignupFormState }) {
  const section = useSectionMotion();
  const {
    idInputRef,
    passwordInputRef,
    nameInputRef,
    values,
    errors,
    checkAvailability,
    lastAvailabilityTarget,
    currentIdAvailability,
    setField,
    onCheckAvailability,
    onIdBlur,
    idErrorMessage,
    passwordErrorMessage,
    hasMinLength,
    hasAlphaNumeric,
    isCard1Complete,
    unlockedStep,
    unlockStep,
  } = form;
  return (
    <Animated.View layout={section.layout} style={styles.sectionCard}>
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
            checkAvailability.isPending && lastAvailabilityTarget === "id" ? (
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
              unlockStep(2);
            }
          }}
          onSubmitEditing={() => {
            if (isCard1Complete) {
              unlockStep(2);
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
  );
}
