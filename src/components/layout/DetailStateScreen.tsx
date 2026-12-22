import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { GlassTopBar, useGlassTopBarScroll } from "../ui";
import { Screen } from "./Screen";

/** 상세를 받는 중이거나 받지 못했을 때의 화면 틀. 상단바와 뒤로 버튼은 상세와 같다. */
export function DetailStateScreen({
  title,
  topBarTestID,
  testID,
  contentTestID,
  style,
  children,
}: {
  title: string;
  topBarTestID: string;
  testID?: string;
  contentTestID?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const router = useRouter();
  const glass = useGlassTopBarScroll();
  return (
    <Screen scroll={false} padded={false} applyTopInset={false} testID={testID}>
      <View style={[style, glass.belowBarStyle]} testID={contentTestID}>
        {children}
      </View>
      <GlassTopBar
        title={title}
        back
        onBack={() => router.back()}
        testID={topBarTestID}
      />
    </Screen>
  );
}
