import { AppIcon } from "@/components/ui/app-icon";
import { isQueryOffline } from "../../lib/queryState";
import { useEffect } from "react";
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  SlideInDown,
  useReducedMotion,
} from "react-native-reanimated";
import { AppText, ErrorState, Skeleton } from "../ui";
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

  const policyQuery = useActiveSitePolicy(resolvedPolicyType, {
    enabled: resolvedPolicyType != null,
  });
  const { data: policy, refetch } = policyQuery;
  const offline = isQueryOffline(policyQuery);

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
          <AppText variant="heading">{sheetTitle}</AppText>
          <Pressable
            accessibilityLabel="닫기"
            accessibilityRole="button"
            onPress={onClose}
            style={styles.closeButton}
          >
            <AppIcon name="close" size={18} color={theme.colors.text} />
            <AppText variant="label" weight="semibold">
              닫기
            </AppText>
          </Pressable>
        </View>
        {policyQuery.isPending && !offline ? (
          <View style={styles.sheetSkeleton} testID="terms-sheet-skeleton">
            <Skeleton width={160} height={18} />
            <Skeleton width="100%" height={20} style={styles.skeletonGap} />
            <Skeleton width="100%" height={20} />
            <Skeleton width="80%" height={20} />
            <Skeleton width="100%" height={20} style={styles.skeletonGap} />
            <Skeleton width="64%" height={20} />
          </View>
        ) : offline || (policyQuery.isError && !policy) ? (
          <ErrorState
            message="약관을 불러오지 못했어요. 다시 시도해주세요."
            error={policyQuery.error}
            onRetry={() => void refetch()}
          />
        ) : (
          <ScrollView contentContainerStyle={styles.sheetBody}>
            {effectiveDateText ? (
              <AppText
                variant="caption"
                tone="muted"
                weight="regular"
                style={styles.effectiveDate}
              >
                {effectiveDateText}
              </AppText>
            ) : null}
            {sheetContent.trim() ? (
              <LegalBlocks content={sheetContent} />
            ) : (
              <AppText variant="body">등록된 약관 내용이 없어요.</AppText>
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
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing["2"],
    paddingBottom: theme.spacing["3"],
  },
  closeButton: {
    minWidth: 64,
    height: theme.layout.touchTarget,
    paddingHorizontal: theme.spacing["2"],
    borderRadius: theme.radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing["1"],
    backgroundColor: theme.colors.surface,
  },
  sheetBody: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing["1"],
    paddingBottom: theme.spacing["8"],
  },
  effectiveDate: {
    marginBottom: theme.spacing["3"],
  },
  sheetSkeleton: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing["1"],
    gap: theme.spacing["2"],
  },
  skeletonGap: {
    marginTop: theme.spacing["4"],
  },
});
