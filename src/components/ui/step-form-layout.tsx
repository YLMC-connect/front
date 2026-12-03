import { BlurTargetView } from "expo-blur";
import { useEffect, useRef, type ReactNode } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { theme } from "../../constants/theme";
import type { StepForm } from "../../hooks/useStepForm";
import { AppText } from "./app-text";
import { ConfirmDialog } from "./dialog";
import {
  FLOATING_BOTTOM_BAR_INSET,
  FloatingBottomBar,
} from "./floating-bottom-bar";
import { GlassTopBar, useGlassTopBarScroll } from "./glass-top-bar";
import { AnimatedProgressFill } from "./motion";
import { PageScrollView } from "./no-scroll-edge";

/** 단계 진행 막대. 위 상단 바 오른쪽의 "1/3" 과 함께 지금 위치를 알린다. */
export function StepProgress({
  step,
  total,
  testID = "step-progress",
}: {
  /** 0부터 센 지금 단계. */
  step: number;
  total: number;
  testID?: string;
}) {
  const current = step + 1;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${total}단계 중 ${current}단계`}
      accessibilityValue={{ min: 1, max: total, now: current }}
      style={styles.track}
      testID={testID}
    >
      <AnimatedProgressFill
        percent={(current / total) * 100}
        style={styles.fill}
        testID={`${testID}-fill`}
      />
    </View>
  );
}

/**
 * 단계형 글쓰기 창 뼈대(나눔 등록·소모임 개설·기도제목 등록).
 * 상단 바(첫 단계 ×, 그다음 ‹ 뒤로 + 오른쪽 "n/전체") → 진행 막대 → 단계 제목 → 입력 →
 * 아래 주 버튼("다음", 마지막 단계는 `submitLabel`). 닫기 확인 창도 여기서 그린다.
 * 단계 상태와 뒤로·닫기 동작은 `useStepForm` 이 맡는다.
 * 상단 바와 진행 막대는 함께 반투명 유리(`GlassTopBar`) 안에 떠 있고 입력이 그 아래로 지나간다.
 * 바텀 모달이라 위 안전 영역 없이 20 만 비운다.
 */
export function StepFormLayout({
  form,
  title,
  heading,
  submitLabel,
  onNext,
  onSubmit,
  loading = false,
  error,
  children,
  testID,
  headerTestID,
  submitTestID,
}: {
  form: StepForm;
  title: string;
  /** 단계마다 묻는 한 줄("어떤 모임인가요?"). */
  heading: string;
  submitLabel: string;
  /** 다음 버튼. 그 단계 검증을 하고 통과하면 `form.next()` 를 부른다. */
  onNext: () => void;
  onSubmit: () => void;
  loading?: boolean;
  /** 입력 아래에 보일 오류 문구. */
  error?: string;
  children: ReactNode;
  testID?: string;
  headerTestID?: string;
  /** 마지막 단계 주 버튼 testID. 다음 버튼은 `${submitTestID}-next`. */
  submitTestID?: string;
}) {
  const { step, total, isFirst, isLast } = form;
  const blurTarget = useRef<View | null>(null);
  const glass = useGlassTopBarScroll({ safeArea: false });
  const { fadeProgress } = glass;
  // 단계가 바뀌면 스크롤을 새로 그려 맨 위부터 보이므로 그라데이션도 처음(0)으로 되돌린다.
  useEffect(() => {
    fadeProgress.set(0);
  }, [fadeProgress, step]);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.root}
      testID={testID}
    >
      <BlurTargetView ref={blurTarget} style={styles.scrollArea}>
        <PageScrollView
          // 단계가 바뀌면 맨 위부터 보이게 새로 그린다.
          key={step}
          {...glass.scrollProps}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[styles.body, glass.contentStyle]}
        >
          <TouchableWithoutFeedback
            onPress={Keyboard.dismiss}
            accessible={false}
          >
            <View>
              <AppText
                accessibilityRole="header"
                variant="title"
                style={styles.heading}
              >
                {heading}
              </AppText>
              {children}
              {error ? (
                <AppText
                  accessibilityRole="alert"
                  variant="label"
                  tone="danger"
                  style={styles.errorText}
                >
                  {error}
                </AppText>
              ) : null}
            </View>
          </TouchableWithoutFeedback>
        </PageScrollView>
      </BlurTargetView>
      <GlassTopBar
        title={title}
        close={isFirst}
        back={!isFirst}
        onBack={isFirst ? form.requestClose : form.back}
        right={
          <AppText
            variant="label"
            weight="semibold"
            tone="muted"
            accessibilityLabel={`${total}단계 중 ${step + 1}단계`}
          >
            {`${step + 1}/${total}`}
          </AppText>
        }
        safeArea={false}
        blurTarget={blurTarget}
        fadeProgress={glass.fadeProgress}
        onLayout={glass.onBarLayout}
        testID={headerTestID}
      >
        <StepProgress
          step={step}
          total={total}
          testID={testID ? `${testID}-progress` : undefined}
        />
      </GlassTopBar>

      <FloatingBottomBar
        disabled={loading}
        label={isLast ? submitLabel : "다음"}
        loading={isLast && loading}
        onPress={isLast ? onSubmit : onNext}
        testID={
          submitTestID
            ? isLast
              ? submitTestID
              : `${submitTestID}-next`
            : undefined
        }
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
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  scrollArea: { flex: 1 },
  track: {
    height: 4,
    marginHorizontal: theme.layout.screenX,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surfaceSubtle,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
  },
  body: { paddingBottom: FLOATING_BOTTOM_BAR_INSET },
  heading: {
    marginHorizontal: theme.layout.screenX,
    marginTop: theme.spacing["6"],
    marginBottom: theme.spacing["5"],
  },
  errorText: {
    marginHorizontal: theme.layout.screenX,
    marginTop: theme.spacing["3"],
  },
});
