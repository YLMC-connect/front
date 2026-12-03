import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Screen } from "../src/components/layout/Screen";
import { AppIcon } from "../src/components/ui/app-icon";
import {
  AppText,
  Button,
  Card,
  GlassTopBar,
  MotionEnter,
  useGlassTopBarInset,
} from "../src/components/ui";
import { theme } from "../src/constants/theme";

export default function NotFoundScreen() {
  const insets = useSafeAreaInsets();
  const barInset = useGlassTopBarInset();

  const handleBack = () => {
    if (typeof router.canGoBack === "function" && router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        <MotionEnter
          mode="fadeUp"
          style={[styles.contentWrap, { marginTop: barInset }]}
        >
          <View style={styles.content} testID="not-found-empty">
            <AppText
              variant="label"
              weight="semibold"
              tone="muted"
              style={styles.code}
            >
              404
            </AppText>

            <View style={styles.illustration}>
              <AppIcon
                name="search-off"
                size={36}
                color={theme.colors.primaryStrong}
              />
            </View>

            <View style={styles.textBlock}>
              <AppText variant="title" style={styles.title}>
                페이지를 찾을 수 없어요
              </AppText>
              <AppText variant="body" tone="muted" style={styles.centered}>
                주소가 잘못됐거나{"\n"}
                페이지가 옮겨졌거나 삭제됐을 수 있어요
              </AppText>
            </View>

            <Card style={styles.tipCard}>
              <AppText
                variant="caption"
                weight="regular"
                tone="muted"
                style={styles.centered}
              >
                주소를 다시 확인하거나 홈으로 이동해주세요
              </AppText>
            </Card>
          </View>

          {/* Bottom Action Controls */}
          <View
            style={[
              styles.actionContainer,
              { paddingBottom: Math.max(insets.bottom, theme.spacing[6]) },
            ]}
          >
            <View style={styles.buttonRow}>
              <View style={styles.buttonFlex}>
                <Button
                  variant="secondary"
                  icon="chevron-left"
                  onPress={handleBack}
                  testID="not-found-back-button"
                >
                  이전으로
                </Button>
              </View>
              <View style={styles.buttonFlexPrimary}>
                <Button
                  variant="primary"
                  icon="home"
                  onPress={() => router.replace("/")}
                  testID="not-found-home-button"
                >
                  홈으로 가기
                </Button>
              </View>
            </View>
          </View>
        </MotionEnter>
        <GlassTopBar
          title=""
          back
          onBack={handleBack}
          testID="not-found-topbar"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  contentWrap: {
    flex: 1,
    justifyContent: "space-between",
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: theme.layout.screenX,
    paddingBottom: theme.spacing[6],
  },
  code: {
    marginBottom: theme.spacing[3],
  },
  // 빈 상태 일러스트 규격: 84 원, primary-subtle 바탕, primary-strong 아이콘.
  illustration: {
    width: 84,
    height: 84,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primarySubtle,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: theme.spacing[5],
  },
  textBlock: {
    alignItems: "center",
    gap: theme.spacing[2],
  },
  title: {
    textAlign: "center",
    letterSpacing: -0.4,
  },
  centered: {
    textAlign: "center",
  },
  tipCard: {
    marginTop: theme.spacing[6],
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[3],
  },
  actionContainer: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[3],
  },
  buttonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
  },
  buttonFlex: {
    flex: 1,
  },
  buttonFlexPrimary: {
    flex: 1.4,
  },
});
