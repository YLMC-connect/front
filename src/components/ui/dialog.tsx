import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Text } from "@/components/ui/text";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { theme } from "../../constants/theme";
import {
  useAndroidModalBottomInset,
  withBottomInset,
} from "../../hooks/useAndroidBottomInset";
import { AppIcon } from "./app-icon";
import { Button } from "./buttons";
import { Radio } from "./checkbox";
import {
  MotionPressable,
  motionEasing,
  motionExitDuration,
  useMotionPresence,
} from "./motion";

/** 이 높이(px) 이하인 바텀시트는 보통(200ms), 더 높으면 느림(300ms)으로 연다. */
const SHEET_SHORT_MAX_HEIGHT = 200;

export function ConfirmDialog({
  visible,
  title,
  message,
  onCancel,
  onConfirm,
  confirmText = "확인",
  cancelText = "취소",
  danger = false,
  loading = false,
}: {
  visible: boolean;
  title: string;
  message?: string;
  onCancel: () => void;
  onConfirm: () => void;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  /** 확인을 눌러 처리하는 중. 두 번 누르거나 창을 닫지 못하게 한다. */
  loading?: boolean;
}) {
  // 창이 사라지는 동안(visible=false)이나 처리 중에 또 눌러도 한 번만 실행한다.
  const locked = loading || !visible;
  const handleCancel = () => {
    if (!locked) onCancel();
  };
  const handleConfirm = () => {
    if (!locked) onConfirm();
  };
  // 배경이 먼저 어두워지고(progress), 패널은 목록 간격(60ms) 뒤 4% 작은 크기에서 커진다.
  const { mounted, progress, reduceMotion } = useMotionPresence(visible);
  const panelProgress = useSharedValue(0);
  useEffect(() => {
    const duration = theme.motion.duration.base;
    if (reduceMotion) {
      panelProgress.value = visible ? 1 : 0;
      return;
    }
    panelProgress.value = visible
      ? withDelay(
          theme.motion.stagger,
          withTiming(1, { duration, easing: motionEasing.standard }),
        )
      : withTiming(0, {
          duration: motionExitDuration(duration),
          easing: motionEasing.exit,
        });
  }, [panelProgress, reduceMotion, visible]);
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));
  const panelStyle = useAnimatedStyle(() => ({
    opacity: panelProgress.value,
    transform: [{ scale: interpolate(panelProgress.value, [0, 1], [0.96, 1]) }],
  }));

  return (
    <Modal
      transparent
      visible={mounted}
      animationType="none"
      onRequestClose={handleCancel}
    >
      <View style={styles.modalOverlay}>
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.modalBackdrop, backdropStyle]}
        />
        <Animated.View
          testID="confirm-dialog-panel"
          style={[styles.dialog, panelStyle]}
        >
          {danger ? (
            <View style={styles.dialogWarnIcon} testID="confirm-dialog-warning">
              <AppIcon
                name="warning-amber"
                size={24}
                color={theme.colors.dangerIcon}
              />
            </View>
          ) : null}
          {/* 글씨가 크거나 글이 길면 글만 스크롤하고 버튼은 늘 보이게 한다. */}
          <ScrollView
            alwaysBounceVertical={false}
            style={styles.dialogScroll}
            testID="confirm-dialog-scroll"
          >
            <Text
              accessibilityRole="header"
              lineBreakStrategyIOS="hangul-word"
              style={styles.dialogTitle}
            >
              {title}
            </Text>
            {message ? (
              <Text
                lineBreakStrategyIOS="hangul-word"
                style={styles.dialogText}
              >
                {message}
              </Text>
            ) : null}
          </ScrollView>
          {/* 버튼은 세로로 쌓는다: 주 버튼(꽉 참) 위, 바탕 없는 취소 글자 버튼 아래. */}
          <View style={styles.dialogActions} testID="confirm-dialog-actions">
            <Button
              variant={danger ? "danger" : "primary"}
              size="lg"
              loading={loading}
              onPress={handleConfirm}
              testID="confirm-dialog-confirm"
            >
              {confirmText}
            </Button>
            <MotionPressable
              accessibilityRole="button"
              accessibilityLabel={cancelText}
              disabled={loading}
              onPress={handleCancel}
              style={[
                styles.dialogCancel,
                loading ? { opacity: theme.opacity.disabled } : null,
              ]}
              testID="confirm-dialog-cancel"
            >
              <Text style={styles.dialogCancelText}>{cancelText}</Text>
            </MotionPressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

export function BottomSheet({
  visible,
  title,
  children,
  footer,
  scrollable = false,
  onClose,
}: {
  visible: boolean;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  /** 내용이 길어 시트 최대 높이를 넘으면 내용만 스크롤하고 footer 는 바닥에 남긴다. */
  scrollable?: boolean;
  onClose: () => void;
}) {
  const bottomInset = useAndroidModalBottomInset();
  const scrollRef = useRef<ScrollView | null>(null);
  // 시트의 입력칸은 내용 맨 끝에 있다(신고 내용). 키보드로 시트가 낮아지면 그 칸이 보이게 끝으로 내린다.
  useEffect(() => {
    if (!visible || !scrollable) return;
    const subscription = Keyboard.addListener("keyboardDidShow", () =>
      scrollRef.current?.scrollToEnd({ animated: true }),
    );
    return () => subscription.remove();
  }, [scrollable, visible]);
  const [sheetMeasured, setSheetMeasured] = useState(false);
  const [sheetTall, setSheetTall] = useState(false);
  const sheetHeight = useSharedValue(0);
  // 열림: 낮은 시트 200ms · 높은 시트 300ms(standard), 배경 200ms. 닫힘: 둘 다 180ms(exit).
  // 동작 줄이기: 이동 없이 패널·배경 투명도만 120ms.
  const exitDuration = motionExitDuration(theme.motion.duration.slow);
  const reducedDuration = theme.motion.duration.fast;
  const { mounted, progress, reduceMotion } = useMotionPresence(visible, {
    duration: sheetTall
      ? theme.motion.duration.slow
      : theme.motion.duration.base,
    exitDuration,
    enterReady: sheetMeasured,
    reducedDuration,
  });
  const { progress: backdropProgress } = useMotionPresence(visible, {
    duration: theme.motion.duration.base,
    exitDuration,
    enterReady: sheetMeasured,
    reducedDuration,
  });
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropProgress.value,
  }));
  // 패널은 투명도 없이 바닥에서 올라온다. 높이를 재기 전 첫 화면에만 숨겨 제자리 깜빡임을 막는다.
  const panelStyle = useAnimatedStyle(() => {
    const measured = sheetHeight.value > 0;
    if (reduceMotion) {
      return {
        opacity: measured ? progress.value : 0,
        transform: [{ translateY: 0 }],
      };
    }
    return {
      opacity: measured ? 1 : 0,
      transform: [
        {
          translateY:
            (1 - progress.value) *
            Math.max(sheetHeight.value, theme.motion.distance.sm),
        },
      ],
    };
  });

  return (
    <Modal
      transparent
      visible={mounted}
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.sheetOverlay}>
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.sheetBackdrop, backdropStyle]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="닫기"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        {/* 키보드가 올라오면 시트를 그 위로 올려 입력칸과 아래 버튼이 가려지지 않게 한다. */}
        <KeyboardAvoidingView
          behavior="padding"
          pointerEvents="box-none"
          style={styles.sheetKeyboardArea}
        >
          <Animated.View
            testID="bottom-sheet-panel"
            onLayout={(event) => {
              const height = event.nativeEvent.layout.height;
              sheetHeight.value = height;
              const tall = height > SHEET_SHORT_MAX_HEIGHT;
              if (tall !== sheetTall) setSheetTall(tall);
              if (!sheetMeasured) setSheetMeasured(true);
            }}
            style={[withBottomInset(styles.sheet, bottomInset), panelStyle]}
          >
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>{title}</Text>
            {scrollable ? (
              <ScrollView
                ref={scrollRef}
                alwaysBounceVertical={false}
                keyboardDismissMode="on-drag"
                contentContainerStyle={styles.sheetContent}
                keyboardShouldPersistTaps="handled"
                style={styles.sheetScroll}
                testID="bottom-sheet-scroll"
              >
                {children}
              </ScrollView>
            ) : (
              <View style={styles.sheetContent}>{children}</View>
            )}
            {footer ? <View style={styles.sheetFooter}>{footer}</View> : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

export function RadioSheet({
  visible,
  title,
  options,
  value,
  hint,
  confirmText = "확인",
  danger = false,
  children,
  onClose,
  onConfirm,
  onValueChange,
  confirmDisabled = false,
}: {
  visible: boolean;
  title: string;
  options: readonly {
    value: string;
    label: string;
    description?: string;
    disabled?: boolean;
  }[];
  value: string;
  hint?: string;
  confirmText?: string;
  danger?: boolean;
  children?: ReactNode;
  onClose: () => void;
  onConfirm: () => void;
  onValueChange?: (value: string) => void;
  confirmDisabled?: boolean;
}) {
  const compact = options.length > 5;

  return (
    <BottomSheet
      visible={visible}
      title={title}
      onClose={onClose}
      scrollable
      footer={
        <>
          {/* 나란히 둔 두 버튼은 아래 끝이 맞게 둘 다 52 로 맞춘다(보조 버튼 기본은 48). */}
          <View style={styles.sheetAction}>
            <MotionPressable
              accessibilityRole="button"
              accessibilityLabel="취소"
              onPress={onClose}
              style={({ pressed }) => [
                styles.sheetCancel,
                pressed ? styles.sheetCancelPressed : null,
              ]}
              testID="radio-sheet-cancel"
            >
              <Text style={styles.sheetCancelText}>취소</Text>
            </MotionPressable>
          </View>
          <View style={styles.sheetAction}>
            <Button
              variant={danger ? "danger" : "primary"}
              size="lg"
              onPress={onConfirm}
              testID="radio-sheet-confirm"
              disabled={confirmDisabled}
            >
              {confirmText}
            </Button>
          </View>
        </>
      }
    >
      <View style={styles.radioList}>
        {options.map((option, index) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole={onValueChange ? "radio" : undefined}
              accessibilityState={{
                selected,
                disabled: option.disabled,
              }}
              onPress={
                onValueChange && !option.disabled
                  ? () => onValueChange(option.value)
                  : undefined
              }
              style={[
                styles.radioOption,
                compact ? styles.radioOptionCompact : null,
                index === options.length - 1 ? styles.radioOptionLast : null,
                option.disabled ? styles.radioOptionDisabled : null,
              ]}
            >
              {/* 표시만 공통 Radio 로 그린다. 누름·낭독은 바깥 행이 맡는다. */}
              <View
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                <Radio checked={selected} style={styles.radioMark} />
              </View>
              <View style={styles.radioTextWrap}>
                <Text
                  style={[
                    styles.radioLabel,
                    compact ? styles.radioLabelCompact : null,
                    selected ? styles.radioLabelSelected : null,
                  ]}
                >
                  {option.label}
                </Text>
                {option.description ? (
                  <Text style={styles.radioDescription}>
                    {option.description}
                  </Text>
                ) : null}
              </View>
              {option.disabled ? (
                <Text style={styles.radioMeta}>현재 상태</Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      {children}
      {hint ? (
        <View
          style={[styles.radioHint, danger ? styles.radioHintDanger : null]}
        >
          <Text
            style={[
              styles.radioHintText,
              danger ? styles.radioHintDangerText : null,
            ]}
          >
            {hint}
          </Text>
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
  },
  modalBackdrop: {
    backgroundColor: theme.colors.sheetOverlay,
  },
  dialog: {
    width: "100%",
    maxWidth: 320,
    maxHeight: "90%",
    borderRadius: theme.radius.lg,
    paddingTop: theme.spacing["6"],
    paddingHorizontal: theme.spacing["5"],
    paddingBottom: theme.spacing["3"],
    backgroundColor: theme.colors.surface,
    ...theme.shadow.lg,
  },
  dialogWarnIcon: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.full,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: theme.spacing["3"],
    backgroundColor: theme.colors.dangerSubtle,
  },
  dialogScroll: { flexGrow: 0, flexShrink: 1 },
  dialogTitle: {
    ...theme.typography.heading,
    textAlign: "center",
    color: theme.colors.text,
  },
  dialogText: {
    ...theme.typography.body,
    marginTop: theme.spacing["2"],
    textAlign: "center",
    color: theme.colors.text,
  },
  dialogActions: {
    alignSelf: "stretch",
    marginTop: theme.spacing["6"],
    gap: theme.spacing["1"],
  },
  dialogCancel: {
    minHeight: theme.size.buttonHeightSm,
    alignItems: "center",
    justifyContent: "center",
  },
  dialogCancelText: {
    ...theme.typography.label,
    fontFamily: theme.font.semibold,
    fontWeight: "normal",
    color: theme.colors.textMuted,
  },
  sheetOverlay: { flex: 1 },
  sheetKeyboardArea: { flex: 1, justifyContent: "flex-end" },
  sheetBackdrop: {
    backgroundColor: theme.colors.sheetOverlay,
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    maxHeight: "90%",
    paddingTop: theme.spacing["2"],
    paddingHorizontal: 0,
    paddingBottom: 0,
    ...theme.shadow.sheet,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.border,
    alignSelf: "center",
  },
  sheetTitle: {
    ...theme.typography.heading,
    paddingHorizontal: theme.spacing["5"],
    paddingTop: theme.spacing["2"],
    paddingBottom: theme.spacing["4"],
    color: theme.colors.text,
  },
  sheetScroll: { flexGrow: 0, flexShrink: 1 },
  sheetContent: {
    gap: theme.spacing["3"],
    paddingHorizontal: theme.spacing["5"],
    paddingBottom: theme.spacing["2"],
  },
  sheetFooter: {
    paddingTop: theme.spacing["3"],
    paddingHorizontal: theme.spacing["5"],
    paddingBottom: theme.spacing["6"],
    flexDirection: "row",
    gap: 8,
  },
  sheetAction: { flex: 1 },
  sheetCancel: {
    minHeight: theme.size.buttonHeight,
    paddingHorizontal: theme.spacing["5"],
    borderRadius: theme.radius.full,
    // 공통 보조 버튼(Button secondary)과 같은 연한 파랑 채움.
    backgroundColor: theme.colors.primarySubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetCancelPressed: { backgroundColor: theme.colors.primary200 },
  sheetCancelText: {
    ...theme.typography.label,
    fontFamily: theme.font.semibold,
    fontWeight: "normal",
    color: theme.colors.primaryStrong,
  },
  radioList: {},
  radioOption: {
    minHeight: 48,
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  radioOptionCompact: {
    minHeight: 44,
    paddingVertical: 12,
  },
  radioOptionLast: { borderBottomWidth: 0 },
  radioOptionDisabled: { opacity: 0.45 },
  // 공통 Radio 줄 높이(44)를 빼고 표시(22)만 남긴다.
  radioMark: { minHeight: 0 },
  radioTextWrap: { flex: 1, minWidth: 0 },
  radioLabel: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.medium,
  },
  radioLabelCompact: {
    ...theme.typography.label,
  },
  radioLabelSelected: { fontWeight: theme.fontWeight.bold },
  radioDescription: {
    ...theme.typography.caption,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  radioMeta: { ...theme.typography.caption, color: theme.colors.textMuted },
  radioHint: {
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceSubtle,
  },
  radioHintText: {
    ...theme.typography.caption,
    color: theme.colors.textMuted,
  },
  radioHintDanger: {
    backgroundColor: theme.colors.dangerSubtle,
  },
  radioHintDangerText: {
    color: theme.colors.dangerText,
  },
});
