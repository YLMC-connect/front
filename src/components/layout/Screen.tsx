import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigation, usePathname } from "expo-router";
import {
  Keyboard,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Text } from "@/components/ui/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { theme } from "../../constants/theme";
import { useAndroidBottomInset } from "../../hooks/useAndroidBottomInset";
import { SCREEN_HEADER_VERTICAL_PADDING } from "../ui/screen-header";
import { PageScrollView } from "../ui/no-scroll-edge";

const rootTabPaths = new Set([
  "/",
  "/market",
  "/group",
  "/prayer",
  "/life-study",
]);
export function Screen({
  children,
  scroll = true,
  padded = true,
  applyTopInset = true,
  resetScrollOnFocus = false,
  backgroundColor,
  style,
  testID,
  refreshing,
  onRefresh,
}: {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  applyTopInset?: boolean;
  resetScrollOnFocus?: boolean;
  /** Override default canvas bg (e.g. white home sheet to tab bar). */
  backgroundColor?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  refreshing?: boolean;
  onRefresh?: () => void | Promise<void>;
}) {
  const pathname = usePathname();
  const navigation = useNavigation();
  const scrollRef = useRef<ScrollView | null>(null);
  const insets = useSafeAreaInsets();
  const androidBottomInset = useAndroidBottomInset();
  const [isPullRefreshing, setIsPullRefreshing] = useState(false);
  const [prevRefreshing, setPrevRefreshing] = useState(refreshing);
  if (refreshing !== prevRefreshing) {
    setPrevRefreshing(refreshing);
    if (!refreshing) {
      setIsPullRefreshing(false);
    }
  }
  const contentStyle = rootTabPaths.has(pathname)
    ? styles.contentWithTab
    : styles.content;

  const handlePullRefresh = () => {
    setIsPullRefreshing(true);
    onRefresh?.();
  };

  useEffect(() => {
    if (!resetScrollOnFocus || !scroll) return;
    const unsubscribe = navigation?.addListener?.("focus", () => {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    });
    return unsubscribe;
  }, [navigation, resetScrollOnFocus, scroll]);

  return (
    <View
      testID={testID}
      style={[
        styles.safe,
        backgroundColor ? { backgroundColor } : null,
        applyTopInset
          ? { paddingTop: insets.top + SCREEN_HEADER_VERTICAL_PADDING }
          : null,
        style,
      ]}
    >
      {scroll ? (
        <PageScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={Boolean(refreshing && isPullRefreshing)}
                onRefresh={handlePullRefresh}
                tintColor={theme.colors.primary}
                colors={[theme.colors.primary]}
              />
            ) : undefined
          }
          contentContainerStyle={[
            styles.scrollContent,
            contentStyle,
            androidBottomInset
              ? {
                  paddingBottom:
                    StyleSheet.flatten(contentStyle).paddingBottom +
                    androidBottomInset,
                }
              : null,
            padded ? styles.padded : null,
          ]}
        >
          <Pressable
            accessible={false}
            onPress={Keyboard.dismiss}
            style={styles.fill}
          >
            {children}
          </Pressable>
        </PageScrollView>
      ) : (
        <View style={[styles.fill, padded ? styles.padded : null]}>
          {children}
        </View>
      )}
    </View>
  );
}

export function Section({
  title,
  children,
  trailing,
}: {
  title: string;
  children: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {trailing}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.bg },
  fill: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  content: { paddingBottom: 28 },
  contentWithTab: { paddingBottom: 100 },
  padded: { paddingHorizontal: 18, gap: 16 },
  section: { gap: 10 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    color: theme.colors.text,
    fontWeight: theme.fontWeight.bold,
    fontSize: theme.typography.body.fontSize,
    lineHeight: theme.typography.body.lineHeight,
  },
});
