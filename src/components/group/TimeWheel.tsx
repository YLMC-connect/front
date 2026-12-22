import { useEffect, useRef } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { AppText } from "../ui";
import { theme } from "../../constants/theme";
import { useScaleHeightForFont } from "../../lib/fontScale";
import type { VolunteerTime } from "../../lib/volunteerSchedule";

/**
 * 시각 고르기 바퀴: 오전/오후 · 시 · 분 세 줄을 위아래로 굴려 고른다(분은 10분 간격).
 * 가운데 띠에 멈춘 값이 고른 값이다. 칸을 눌러도 그 값으로 굴러간다.
 * 기기 기본 시간 선택기 모듈이 없어 스크롤로 만든다(앱을 다시 빌드하지 않으려고).
 */

const ITEM_HEIGHT = 44;
const VISIBLE_ROWS = 5;
/** 큰 글씨에서 칸이 이보다 높아지면 세 줄만 보여 시트가 화면을 넘지 않게 한다. */
const TALL_ITEM_HEIGHT = 64;

/** 글씨 크기에 맞춘 칸 높이와 위아래 여백. */
function useWheelSize() {
  const itemHeight = useScaleHeightForFont()(ITEM_HEIGHT);
  const rows = itemHeight > TALL_ITEM_HEIGHT ? 3 : VISIBLE_ROWS;
  return {
    itemHeight,
    height: itemHeight * rows,
    pad: itemHeight * Math.floor(rows / 2),
  };
}

const MERIDIEMS = ["오전", "오후"] as const;
const HOURS = Array.from({ length: 12 }, (_, index) => String(index + 1));
export const WHEEL_MINUTES = [0, 10, 20, 30, 40, 50] as const;
const MINUTE_LABELS = WHEEL_MINUTES.map((minute) =>
  String(minute).padStart(2, "0"),
);

/** 10분 간격에 맞춘다(바퀴에 없는 분은 가까운 아래 칸). */
export function snapToWheel(time: VolunteerTime): VolunteerTime {
  return { hour: time.hour, minute: Math.floor(time.minute / 10) * 10 };
}

export function TimeWheel({
  value,
  onChange,
  testID,
}: {
  value: VolunteerTime;
  onChange: (next: VolunteerTime) => void;
  testID?: string;
}) {
  const { itemHeight, height, pad } = useWheelSize();
  const meridiemIndex = value.hour >= 12 ? 1 : 0;
  const hourIndex = (value.hour % 12 === 0 ? 12 : value.hour % 12) - 1;
  const minuteIndex = Math.max(
    WHEEL_MINUTES.indexOf(value.minute as (typeof WHEEL_MINUTES)[number]),
    0,
  );

  const build = (meridiem: number, hour: number, minute: number) => ({
    hour: ((hour + 1) % 12) + (meridiem === 1 ? 12 : 0),
    minute: WHEEL_MINUTES[minute],
  });

  return (
    <View style={[styles.root, { height }]} testID={testID}>
      <View
        pointerEvents="none"
        style={[styles.band, { top: pad, height: itemHeight }]}
      />
      <WheelColumn
        items={MERIDIEMS}
        index={meridiemIndex}
        onSelect={(next) => onChange(build(next, hourIndex, minuteIndex))}
        label="오전 오후"
        testID={testID ? `${testID}-meridiem` : undefined}
      />
      <WheelColumn
        items={HOURS}
        index={hourIndex}
        onSelect={(next) => onChange(build(meridiemIndex, next, minuteIndex))}
        label="시"
        suffix="시"
        testID={testID ? `${testID}-hour` : undefined}
      />
      <WheelColumn
        items={MINUTE_LABELS}
        index={minuteIndex}
        onSelect={(next) => onChange(build(meridiemIndex, hourIndex, next))}
        label="분"
        suffix="분"
        testID={testID ? `${testID}-minute` : undefined}
      />
    </View>
  );
}

function WheelColumn({
  items,
  index,
  onSelect,
  label,
  suffix = "",
  testID,
}: {
  items: readonly string[];
  index: number;
  onSelect: (index: number) => void;
  label: string;
  suffix?: string;
  testID?: string;
}) {
  const scrollRef = useRef<ScrollView>(null);
  const { itemHeight, pad } = useWheelSize();

  // 값이 밖에서 바뀌면(칸 누름 포함) 그 칸으로 굴린다.
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: index * itemHeight, animated: true });
  }, [index, itemHeight]);

  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.y / itemHeight);
    const clamped = Math.min(Math.max(next, 0), items.length - 1);
    if (clamped !== index) onSelect(clamped);
  };

  // 끌기가 끝났을 때: 튕겨서 놓았으면(속도가 있으면) 관성이 끝날 때 맞추고,
  // 멈춰서 놓았으면 momentum 이벤트가 안 올 수 있으니 여기서 맞춘다.
  const settleIfStopped = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const velocity = event.nativeEvent.velocity?.y ?? 0;
    if (Math.abs(velocity) < 0.05) settle(event);
  };

  // Android 는 contentOffset 을 처음 위치로 쓰지 않아, 그린 뒤 바로 그 칸으로 옮긴다.
  const placeInitial = () => {
    scrollRef.current?.scrollTo({ y: index * itemHeight, animated: false });
  };

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.column}
      contentContainerStyle={{ paddingVertical: pad }}
      contentOffset={{ x: 0, y: index * itemHeight }}
      snapToInterval={itemHeight}
      decelerationRate="fast"
      showsVerticalScrollIndicator={false}
      onMomentumScrollEnd={settle}
      onScrollEndDrag={settleIfStopped}
      onLayout={placeInitial}
      accessibilityLabel={`${label} ${items[index]}${suffix}`}
      testID={testID}
    >
      {items.map((item, itemIndex) => {
        const selected = itemIndex === index;
        return (
          <Pressable
            key={item}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${item}${suffix}`}
            onPress={() => {
              if (!selected) onSelect(itemIndex);
            }}
            style={[styles.item, { height: itemHeight }]}
            testID={testID ? `${testID}-${item}` : undefined}
          >
            <AppText
              variant="title"
              weight={selected ? "bold" : "regular"}
              tone={selected ? undefined : "muted"}
            >
              {item}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: "row",
    gap: theme.spacing[2],
  },
  band: {
    position: "absolute",
    left: 0,
    right: 0,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceSubtle,
  },
  column: { flex: 1 },
  item: {
    alignItems: "center",
    justifyContent: "center",
  },
});
