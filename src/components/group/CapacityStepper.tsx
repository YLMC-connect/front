import { useEffect, useRef } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppIcon } from "../ui/app-icon";
import { AppText, ModalFormTextInput } from "../ui";
import { theme } from "../../constants/theme";

/**
 * 모집 인원 고르기(소모임·봉사 개설 공용): [−] 큰 숫자 명 [+].
 * 누르면 1명씩, 꾹 누르고 있으면 계속 바뀐다. 가운데 숫자는 직접 입력할 수도 있다.
 * 미리 정한 인원 칩(4·8·12명 등)은 두지 않는다.
 */

const REPEAT_DELAY_MS = 400;
const REPEAT_INTERVAL_MS = 90;

export function CapacityStepper({
  value,
  onChange,
  min = 2,
  max = 100,
  label,
  testIDPrefix,
}: {
  /** 입력칸 글자(직접 입력 중엔 비거나 범위를 벗어날 수 있다). */
  value: string;
  onChange: (text: string) => void;
  min?: number;
  max?: number;
  /** 입력칸 이름(예: "소모임 최대인원"). */
  label: string;
  testIDPrefix: string;
}) {
  const number = Number(value);
  const current = Number.isFinite(number) && value !== "" ? number : min;
  // 꾹 누르는 동안 최신 값에서 이어 세려고 ref 로 들고 있는다.
  const currentRef = useRef(current);
  useEffect(() => {
    currentRef.current = current;
  }, [current]);
  const timers = useRef<{
    delay?: ReturnType<typeof setTimeout>;
    repeat?: ReturnType<typeof setInterval>;
  }>({});
  /** 꾹 눌러 이미 바뀌었으면 손을 뗄 때의 누름(onPress)은 세지 않는다. */
  const repeated = useRef(false);

  const stop = () => {
    clearTimeout(timers.current.delay);
    clearInterval(timers.current.repeat);
    timers.current = {};
  };
  useEffect(() => stop, []);

  const step = (delta: number) => {
    const next = Math.max(min, Math.min(max, currentRef.current + delta));
    if (next === currentRef.current) return;
    currentRef.current = next;
    onChange(String(next));
  };

  const startRepeat = (delta: number) => {
    stop();
    repeated.current = false;
    timers.current.delay = setTimeout(() => {
      repeated.current = true;
      step(delta);
      timers.current.repeat = setInterval(
        () => step(delta),
        REPEAT_INTERVAL_MS,
      );
    }, REPEAT_DELAY_MS);
  };

  const button = (delta: -1 | 1) => {
    const disabled = delta < 0 ? current <= min : current >= max;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={delta < 0 ? "1명 줄이기" : "1명 늘리기"}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => {
          if (!repeated.current) step(delta);
        }}
        onPressIn={() => startRepeat(delta)}
        onPressOut={stop}
        hitSlop={6}
        style={[styles.button, disabled ? styles.buttonDisabled : null]}
        testID={`${testIDPrefix}-${delta < 0 ? "minus" : "plus"}`}
      >
        <AppIcon
          name={delta < 0 ? "remove" : "add"}
          size={22}
          color={disabled ? theme.colors.textMuted : theme.colors.primaryStrong}
        />
      </Pressable>
    );
  };

  return (
    <View style={styles.row}>
      {button(-1)}
      <View style={styles.center}>
        <ModalFormTextInput
          accessibilityLabel={label}
          keyboardType="number-pad"
          value={value}
          onChangeText={(text) => onChange(text.replace(/[^0-9]/g, ""))}
          maxLength={3}
          style={styles.input}
          testID={testIDPrefix}
        />
        <AppText variant="body" tone="muted">
          명
        </AppText>
      </View>
      {button(1)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing[3],
  },
  button: {
    width: theme.size.buttonHeight,
    height: theme.size.buttonHeight,
    borderRadius: theme.radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primarySubtle,
  },
  buttonDisabled: {
    backgroundColor: theme.colors.surfaceSubtle,
  },
  center: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing[1],
  },
  input: {
    width: 88,
    height: theme.size.buttonHeight,
    marginHorizontal: 0,
    textAlign: "center",
    fontSize: theme.typography.title.fontSize,
    fontWeight: theme.fontWeight.bold,
  },
});
