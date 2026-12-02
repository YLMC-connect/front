import { useState } from "react";
import { StyleSheet } from "react-native";
import { AppIcon } from "../ui/app-icon";
import { MotionPressable } from "../ui";
import { theme } from "../../constants/theme";
import { FontSizeSheet } from "./FontSizeSheet";

/** 읽는 화면 상단 바 오른쪽의 작은 글씨 크기 버튼. 누르면 3칸 선택 시트를 띄운다. */
export function FontSizeButton({
  testID = "font-size-button",
}: {
  testID?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <MotionPressable
        accessibilityRole="button"
        accessibilityLabel="글씨 크기"
        accessibilityHint="글씨 크기를 고르는 창을 엽니다"
        hitSlop={8}
        onPress={() => setOpen(true)}
        style={styles.button}
        testID={testID}
      >
        <AppIcon
          name="text-size"
          size={22}
          color={theme.colors.primaryStrong}
        />
      </MotionPressable>
      <FontSizeSheet
        visible={open}
        onClose={() => setOpen(false)}
        testID={`${testID}-sheet`}
      />
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    width: theme.layout.touchTarget,
    height: theme.layout.touchTarget,
    alignItems: "center",
    justifyContent: "center",
  },
});
