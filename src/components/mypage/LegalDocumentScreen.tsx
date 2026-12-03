import { BlurTargetView } from "expo-blur";
import { useRouter } from "expo-router";
import { useState, useRef } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Screen } from "../layout/Screen";
import {
  AppText,
  Badge,
  Empty,
  ErrorState,
  GlassTopBar,
  useGlassTopBarScroll,
  UnderlineTabs,
} from "../ui";
import { theme } from "../../constants/theme";
import { LegalBlocks } from "../legal/LegalBlocks";
import { useActiveSitePolicy } from "../../hooks/useSiteContent";
import type { SitePolicyType } from "../../types/siteContentApi";
import { PageScrollView } from "../ui/no-scroll-edge";

export type LegalTab = "terms" | "privacy";

const tabs: readonly { key: LegalTab; label: string }[] = [
  { key: "terms", label: "이용약관" },
  { key: "privacy", label: "개인정보 처리방침" },
];

const POLICY_TYPE: Record<LegalTab, SitePolicyType> = {
  terms: 1,
  privacy: 2,
};

const COPY: Record<LegalTab, { error: string; empty: string }> = {
  terms: {
    error: "약관을 불러오지 못했어요. 다시 시도해 주세요.",
    empty: "등록된 약관이 없어요",
  },
  privacy: {
    error: "개인정보 처리방침을 불러오지 못했어요. 다시 시도해 주세요.",
    empty: "등록된 개인정보 처리방침이 없어요",
  },
};

function formatEnforcedAt(dateStr?: string) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  // 시행일은 보조 정보라 형식이 이상하면 표시만 생략한다.
  if (isNaN(d.getTime())) return null;
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}.${mm}.${dd} 시행`;
}

/** 약관 · 정책: 이용약관과 개인정보 처리방침을 탭으로 오간다. */
export function LegalDocumentScreen({
  initialTab = "terms",
}: {
  initialTab?: LegalTab;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<LegalTab>(initialTab);
  const {
    data: policy,
    isLoading,
    isError,
    refetch,
  } = useActiveSitePolicy(POLICY_TYPE[tab]);

  const effectiveDateText = formatEnforcedAt(policy?.enforcedAt);
  const blurTarget = useRef<View | null>(null);
  const glass = useGlassTopBarScroll({ contentPaddingTop: theme.spacing["4"] });

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        {isLoading ? (
          <View style={[styles.emptyWrap, glass.belowBarStyle]}>
            <ActivityIndicator color={theme.colors.primary} />
          </View>
        ) : isError && !policy ? (
          <View style={[styles.root, glass.belowBarStyle]}>
            <ErrorState
              message={COPY[tab].error}
              onRetry={() => void refetch()}
            />
          </View>
        ) : !policy?.content ? (
          <View style={[styles.root, glass.belowBarStyle]}>
            <Empty icon="description" title={COPY[tab].empty} />
          </View>
        ) : (
          <BlurTargetView ref={blurTarget} style={styles.root}>
            <PageScrollView
              {...glass.scrollProps}
              contentContainerStyle={[styles.body, glass.contentStyle]}
            >
              {policy.title ? (
                <AppText variant="heading">{policy.title}</AppText>
              ) : null}
              {effectiveDateText ? (
                <View style={styles.effective}>
                  <Badge tone="neutral">{effectiveDateText}</Badge>
                </View>
              ) : null}
              {/* 조 제목은 굵은 소제목으로 띄워 어디서 조가 시작되는지 보이게 한다. */}
              <LegalBlocks content={policy.content} gapBeforeFirst />
            </PageScrollView>
          </BlurTargetView>
        )}
        {/* 탭 줄은 상단바와 함께 유리 안에 고정하고, 본문이 그 아래로 지나간다. */}
        <GlassTopBar
          title="약관 · 정책"
          back
          onBack={() => router.back()}
          blurTarget={blurTarget}
          fadeProgress={glass.fadeProgress}
          onLayout={glass.onBarLayout}
          testID="legal-top-bar"
        >
          <UnderlineTabs
            items={tabs}
            active={tab}
            onChange={setTab}
            testIDPrefix="legal-tabs"
          />
        </GlassTopBar>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  body: {
    paddingHorizontal: theme.layout.screenX,
    paddingBottom: theme.spacing["8"],
  },
  effective: {
    marginTop: theme.spacing["2"],
    flexDirection: "row",
  },
  emptyWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
