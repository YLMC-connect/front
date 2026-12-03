import { AppIcon } from "@/components/ui/app-icon";
import { useEffect } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Text } from "@/components/ui/text";
import Animated, {
  Easing,
  FadeIn,
  SlideInDown,
  useReducedMotion,
} from "react-native-reanimated";
import { ErrorState } from "../ui";
import { LegalBlocks } from "../legal/LegalBlocks";
import { theme } from "../../constants/theme";
import { useActiveSitePolicy } from "../../hooks/useSiteContent";
import type { SitePolicyType } from "../../types/siteContentApi";

/**
 * 가입 3단계에서 동의받는 약관. 서버 약관(`GET /api/site-policies/{policyType}`)이
 * 이용약관(1)·개인정보처리방침(2) 두 가지뿐이라 앱도 이 둘만 둔다.
 */
export type TermKey = "tos" | "privacy";

export const termLabels: Record<TermKey, string> = {
  tos: "서비스 이용약관",
  privacy: "개인정보 처리방침",
};

const termPolicyTypes: Record<TermKey, SitePolicyType> = {
  tos: 1,
  privacy: 2,
};

/** 약관 전문 하단 시트. 본문은 서버 약관을 그대로 보인다. */
export function TermsSheet({
  termKey,
  onClose,
}: {
  termKey: TermKey | null;
  onClose: () => void;
}) {
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (termKey) {
      Keyboard.dismiss();
    }
  }, [termKey]);

  const resolvedPolicyType: SitePolicyType | null = termKey
    ? termPolicyTypes[termKey]
    : null;

  const {
    data: policy,
    isLoading,
    isError,
    refetch,
  } = useActiveSitePolicy(resolvedPolicyType, {
    enabled: resolvedPolicyType != null,
  });

  if (!termKey) return null;

  const formatEnforcedAt = (dateStr?: string) => {
    if (!dateStr) return null;
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return null;
      return `시행일자: ${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
    } catch {
      // 의도된 무시: 시행일자는 보조 정보라 형식이 이상하면 표시만 생략한다.
      return null;
    }
  };

  const defaultTitle = termLabels[termKey];

  const sheetTitle = policy?.title || defaultTitle;
  const effectiveDateText = formatEnforcedAt(policy?.enforcedAt);
  const sheetContent = policy?.content ?? "";

  return (
    <View style={styles.sheetLayer}>
      <Animated.View
        entering={reduceMotion ? undefined : FadeIn.duration(260)}
        style={StyleSheet.absoluteFill}
      >
        <Pressable
          style={styles.sheetDim}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="배경 닫기"
        />
      </Animated.View>
      <Animated.View
        entering={
          reduceMotion
            ? undefined
            : SlideInDown.duration(320).easing(Easing.out(Easing.cubic))
        }
        style={styles.sheet}
      >
        <View style={styles.handleWrap}>
          <View style={styles.handle} />
        </View>
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>{sheetTitle}</Text>
          <Pressable
            accessibilityLabel="닫기"
            accessibilityRole="button"
            onPress={onClose}
            style={styles.closeButton}
          >
            <AppIcon name="close" size={18} color={theme.colors.text} />
            <Text style={styles.closeText}>닫기</Text>
          </Pressable>
        </View>
        {isLoading ? (
          <View style={styles.sheetLoadingWrap}>
            <ActivityIndicator color={theme.colors.primary} />
          </View>
        ) : isError && !policy ? (
          <ErrorState
            message="약관을 불러오지 못했어요. 다시 시도해주세요."
            onRetry={() => void refetch()}
          />
        ) : (
          <ScrollView contentContainerStyle={styles.sheetBody}>
            {effectiveDateText ? (
              <Text style={styles.effectiveDate}>{effectiveDateText}</Text>
            ) : null}
            {sheetContent.trim() ? (
              <LegalBlocks content={sheetContent} />
            ) : (
              <Text style={styles.fullText}>등록된 약관 내용이 없어요.</Text>
            )}
          </ScrollView>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheetLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 50,
    justifyContent: "flex-end",
  },
  sheetDim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.colors.sheetOverlay,
  },
  sheet: {
    height: "90%",
    maxHeight: "90%",
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
    backgroundColor: theme.colors.bg,
    ...theme.shadow.sheet,
  },
  handleWrap: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.border,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 12,
  },
  sheetTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.heading.fontSize,
    lineHeight: theme.typography.heading.lineHeight,
    fontWeight: theme.fontWeight.bold,
  },
  closeButton: {
    minWidth: 64,
    height: theme.layout.touchTarget,
    paddingHorizontal: 8,
    borderRadius: theme.radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: theme.colors.surface,
  },
  closeText: {
    color: theme.colors.text,
    fontSize: theme.typography.label.fontSize,
    lineHeight: theme.typography.label.lineHeight,
    fontWeight: theme.fontWeight.semibold,
  },
  sheetBody: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 28,
  },
  effectiveDate: {
    marginBottom: 10,
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
  },
  fullText: {
    color: theme.colors.text,
    fontSize: theme.typography.body.fontSize,
    lineHeight: theme.typography.body.lineHeight,
  },
  sheetLoadingWrap: {
    paddingVertical: 48,
    alignItems: "center",
    justifyContent: "center",
  },
});
