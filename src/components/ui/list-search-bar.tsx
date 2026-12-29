import { StyleSheet, View } from "react-native";
import { useScaleHeightForFont } from "../../lib/fontScale";
import { SEARCH_FIELD_STICKY_HEIGHT, SearchField } from "./search-field";

/** 목록 검색어 최대 길이. */
const SEARCH_MAX_LENGTH = 50;

/** 탭 목록의 검색칸. 여는 동안 세그먼트 자리에 대신 놓여 목록 위치가 바뀌지 않는다. */
export function ListSearchBar({
  onChangeText,
  placeholder,
  testID,
  value,
}: {
  onChangeText: (value: string) => void;
  placeholder: string;
  testID: string;
  value: string;
}) {
  const scaleForFont = useScaleHeightForFont();
  return (
    <View
      style={[styles.bar, { height: scaleForFont(SEARCH_FIELD_STICKY_HEIGHT) }]}
    >
      <SearchField
        accessibilityLabel={placeholder}
        autoFocus
        maxLength={SEARCH_MAX_LENGTH}
        onChangeText={onChangeText}
        placeholder={placeholder}
        returnKeyType="search"
        testID={testID}
        value={value}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexShrink: 0, justifyContent: "flex-start" },
});
