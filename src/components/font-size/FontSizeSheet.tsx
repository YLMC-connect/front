import { StyleSheet, View } from "react-native";
import { AppText, BottomSheet, Button } from "../ui";
import { theme } from "../../constants/theme";
import { FontSizePicker } from "./FontSizePicker";

/** 글씨 크기를 고르는 바텀시트. 칸(또는 줄)을 누르면 바로 바뀌고, 확인·바깥 누르기로 닫는다. */
export function FontSizeSheet({
  visible,
  onClose,
  title = "글씨 크기",
  message = "누르면 바로 바뀌어요. 마이페이지에서 언제든 다시 바꿀 수 있어요.",
  confirmText = "확인",
  testID = "font-size-sheet",
  pickerLayout = "grid",
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  confirmText?: string;
  testID?: string;
  /** 고르기 모양. grid 는 "가" 3칸, list 는 크기별 예문 세로 목록. */
  pickerLayout?: "grid" | "list";
}) {
  return (
    <BottomSheet
      visible={visible}
      title={title}
      onClose={onClose}
      footer={
        // 시트 아래 칸은 가로 줄이라, 감싸서 확인 버튼을 꽉 차게 둔다.
        <View style={styles.confirm}>
          <Button onPress={onClose} testID={`${testID}-confirm`}>
            {confirmText}
          </Button>
        </View>
      }
    >
      <AppText variant="label" tone="muted" style={styles.message}>
        {message}
      </AppText>
      <FontSizePicker layout={pickerLayout} testIDPrefix={`${testID}-option`} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  confirm: {
    flex: 1,
  },
  message: {
    marginBottom: theme.spacing["3"],
  },
});
