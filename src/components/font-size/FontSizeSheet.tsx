import { StyleSheet } from "react-native";
import { AppText, BottomSheet, Button } from "../ui";
import { theme } from "../../constants/theme";
import { FontSizePicker } from "./FontSizePicker";

/** 글씨 크기를 고르는 바텀시트. 칸을 누르면 바로 바뀌고, 확인·바깥 누르기로 닫는다. */
export function FontSizeSheet({
  visible,
  onClose,
  title = "글씨 크기",
  message = "누르면 바로 바뀌어요. 마이페이지에서 언제든 다시 바꿀 수 있어요.",
  confirmText = "확인",
  testID = "font-size-sheet",
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  confirmText?: string;
  testID?: string;
}) {
  return (
    <BottomSheet
      visible={visible}
      title={title}
      onClose={onClose}
      footer={
        <Button onPress={onClose} testID={`${testID}-confirm`}>
          {confirmText}
        </Button>
      }
    >
      <AppText variant="label" tone="muted" style={styles.message}>
        {message}
      </AppText>
      <FontSizePicker testIDPrefix={`${testID}-option`} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  message: {
    marginBottom: theme.spacing["3"],
  },
});
