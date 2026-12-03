import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/text";
import { theme } from "../../src/constants/theme";

export default function SplashScreenRoute() {
  return (
    <View style={styles.root}>
      <View style={styles.topOrb} />
      <View style={styles.bottomOrb} />

      {/* iOS 는 모서리를 자른 Image 의 그림자도 잘라서, 그림자는 바깥 View 에 준다. */}
      <View style={styles.logoShadow}>
        <Image
          source={require("../../assets/brand/icon.png")}
          style={styles.logo}
          accessible={false}
        />
      </View>

      <Text style={styles.title}>열린문 커넥트</Text>
      <Text style={styles.subtitle}>성도와 성도, 마음과 마음을 이어요</Text>

      <View style={styles.dots}>
        {[0.4, 0.6, 0.8].map((opacity) => (
          <View key={opacity} style={[styles.dot, { opacity }]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: theme.colors.primary,
  },
  topOrb: {
    position: "absolute",
    top: -80,
    right: -60,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  bottomOrb: {
    position: "absolute",
    bottom: -100,
    left: -80,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  logoShadow: {
    borderRadius: 25,
    // Android elevation 그림자는 바탕색이 있어야 보인다.
    backgroundColor: theme.colors.surface,
    ...theme.shadow.md,
  },
  logo: {
    width: 112,
    height: 112,
    // 앱 아이콘과 같은 모서리 비율(120 중 27).
    borderRadius: 25,
  },
  title: {
    marginTop: 22,
    color: theme.colors.onPrimary,
    fontSize: theme.typography.title.fontSize,
    lineHeight: theme.typography.title.lineHeight,
    fontWeight: theme.fontWeight.bold,
  },
  subtitle: {
    marginTop: 8,
    color: theme.colors.onPrimary,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
    fontWeight: theme.fontWeight.medium,
  },
  dots: {
    position: "absolute",
    bottom: 64,
    flexDirection: "row",
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.onPrimary,
  },
});
