import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { Screen } from "../layout/Screen";
import {
  AppText,
  Badge,
  Empty,
  ErrorState,
  TopBar,
  UnderlineTabs,
} from "../ui";
import { theme } from "../../constants/theme";
import { useActiveSitePolicy } from "../../hooks/useSiteContent";
import type { SitePolicyType } from "../../types/siteContentApi";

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

/**
 * 서버 약관 본문의 빈 줄을 정리한다. 관리자 편집기에서 온 글은 문단 사이에 빈 줄(공백만 있는 줄 포함)이
 * 여러 개 겹쳐 화면에 큰 빈칸이 생기므로, 연달아 있는 빈 줄은 하나로 줄인다.
 */
export function tidyLegalText(content: string): string {
  return content
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[\s\u00a0]+$/, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** '제 1 조 (목적)'·'제2조의2' 처럼 조가 시작되는 줄. */
const ARTICLE_HEADING = /^제\s*\d+\s*조(?:\s*의\s*\d+)?(?=[\s(（]|$)/;

export type LegalBlock = { kind: "heading" | "text"; text: string };

/**
 * 정리한 약관 본문을 조 제목 줄과 본문 덩어리로 나눈다. 조 제목은 소제목으로 띄우고,
 * 그 사이 줄은 줄바꿈을 살린 한 덩어리 본문으로 둔다. 빈 줄만 있는 덩어리는 버린다.
 */
export function splitLegalBlocks(content: string): LegalBlock[] {
  const blocks: LegalBlock[] = [];
  let buffer: string[] = [];
  const flush = () => {
    const text = buffer.join("\n").trim();
    if (text) blocks.push({ kind: "text", text });
    buffer = [];
  };
  for (const line of tidyLegalText(content).split("\n")) {
    if (ARTICLE_HEADING.test(line.trim())) {
      flush();
      blocks.push({ kind: "heading", text: line.trim() });
    } else {
      buffer.push(line);
    }
  }
  flush();
  return blocks;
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

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.root}>
        <TopBar title="약관 · 정책" back onBack={() => router.back()} />
        <UnderlineTabs
          items={tabs}
          active={tab}
          onChange={setTab}
          testIDPrefix="legal-tabs"
        />
        {isLoading ? (
          <View style={styles.emptyWrap}>
            <ActivityIndicator color={theme.colors.primary} />
          </View>
        ) : isError && !policy ? (
          <ErrorState
            message={COPY[tab].error}
            onRetry={() => void refetch()}
          />
        ) : !policy?.content ? (
          <Empty icon="description" title={COPY[tab].empty} />
        ) : (
          <ScrollView contentContainerStyle={styles.body}>
            {policy.title ? (
              <AppText variant="heading">{policy.title}</AppText>
            ) : null}
            {effectiveDateText ? (
              <View style={styles.effective}>
                <Badge tone="neutral">{effectiveDateText}</Badge>
              </View>
            ) : null}
            {/* 조 제목은 굵은 소제목으로 띄워 어디서 조가 시작되는지 보이게 한다. */}
            {splitLegalBlocks(policy.content).map((block, index) =>
              block.kind === "heading" ? (
                <AppText
                  key={index}
                  variant="body"
                  weight="bold"
                  accessibilityRole="header"
                  style={styles.article}
                  testID="legal-article-heading"
                >
                  {block.text}
                </AppText>
              ) : (
                <AppText key={index} variant="body" style={styles.text}>
                  {block.text}
                </AppText>
              ),
            )}
          </ScrollView>
        )}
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
    paddingTop: theme.spacing["4"],
    paddingBottom: theme.spacing["8"],
  },
  effective: {
    marginTop: theme.spacing["2"],
    flexDirection: "row",
  },
  article: {
    marginTop: theme.spacing["6"],
  },
  text: {
    marginTop: theme.spacing["2"],
  },
  emptyWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
