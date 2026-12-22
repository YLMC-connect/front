import { useRef } from "react";
import { BlurTargetView } from "expo-blur";
import { router, useLocalSearchParams } from "expo-router";
import { RefreshControl, StyleSheet, View } from "react-native";
import { Screen } from "../src/components/layout/Screen";
import {
  AppText,
  Card,
  ErrorState,
  ListSkeleton,
  GlassTopBar,
  useGlassTopBarScroll,
  PeriodStepper,
} from "../src/components/ui";
import { FontSizeButton } from "../src/components/font-size";
import { theme } from "../src/constants/theme";
import {
  useDawnPrayerDetail,
  useDawnPrayerNeighbors,
} from "../src/hooks/useHome";
import { PageScrollView } from "../src/components/ui/no-scroll-edge";
import { usePullRefresh } from "../src/hooks/usePullRefresh";
import { isQueryFailed } from "../src/lib/queryState";

function splitReaderParagraphs(body: string): string[] {
  if (!body) return [];
  return body
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .filter((paragraph) => !/^본문(\s*말씀)?\s*:/i.test(paragraph));
}

export default function DawnPrayerScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const detail = useDawnPrayerDetail(params.id);
  const paragraphs = splitReaderParagraphs(detail.data?.body ?? "");
  const currentId = detail.data?.id.replace(/^dawn-/, "");
  const neighbors = useDawnPrayerNeighbors(currentId);
  const prevId = neighbors.data?.prevId ?? null;
  const nextId = neighbors.data?.nextId ?? null;
  const blurTarget = useRef<View | null>(null);
  const glass = useGlassTopBarScroll({
    contentPaddingTop: theme.spacing[3],
  });
  const refresh = () => Promise.all([detail.refetch(), neighbors.refetch()]);
  const pull = usePullRefresh(refresh);
  const goTo = (id: number | null) => {
    if (id != null) router.setParams({ id: String(id) });
  };

  return (
    <Screen
      scroll={false}
      padded={false}
      applyTopInset={false}
      testID="screen-dawn-prayer"
    >
      <BlurTargetView ref={blurTarget} style={styles.root}>
        {detail.isPending ? (
          <View style={[styles.loading, glass.belowBarStyle]}>
            <ListSkeleton rows={3} />
          </View>
        ) : isQueryFailed(detail) || !detail.data ? (
          <View style={[styles.errorWrap, glass.belowBarStyle]}>
            <ErrorState
              message="새벽기도 말씀요약을 불러오지 못했어요. 다시 시도해주세요."
              onRetry={() => detail.refetch()}
            />
          </View>
        ) : (
          <PageScrollView
            {...glass.scrollProps}
            contentContainerStyle={[styles.body, glass.contentStyle]}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={pull.refreshing}
                onRefresh={pull.onRefresh}
                tintColor={theme.colors.primary}
                colors={[theme.colors.primary]}
                progressViewOffset={glass.progressViewOffset}
              />
            }
          >
            <PeriodStepper
              label={
                detail.data.fullDateLabel ||
                detail.data.dateLabel ||
                detail.data.timeLabel
              }
              labelVariant="label"
              onPrev={() => goTo(prevId)}
              onNext={() => goTo(nextId)}
              prevDisabled={prevId == null}
              nextDisabled={nextId == null}
              prevLabel="이전 날짜"
              nextLabel="다음 날짜"
              prevTestID="dawn-prev-date"
              nextTestID="dawn-next-date"
            />
            <AppText variant="display" style={styles.title}>
              {detail.data.title}
            </AppText>

            <Card style={styles.panel}>
              {paragraphs.length > 0 ? (
                paragraphs.map((paragraph, index) => (
                  <AppText
                    key={`${index}-${paragraph.slice(0, 16)}`}
                    variant="body"
                    style={styles.bodyText}
                  >
                    {paragraph}
                  </AppText>
                ))
              ) : (
                <AppText variant="body" tone="muted" style={styles.bodyText}>
                  등록된 본문 내용이 없어요.
                </AppText>
              )}
            </Card>
          </PageScrollView>
        )}
      </BlurTargetView>
      <GlassTopBar
        title="새벽기도 말씀요약"
        back
        onBack={() => {
          if (router.canGoBack()) {
            router.back();
            return;
          }
          router.replace("/");
        }}
        right={<FontSizeButton testID="dawn-font-size" />}
        blurTarget={blurTarget}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  loading: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[4],
  },
  errorWrap: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[6],
  },
  body: {
    paddingHorizontal: theme.layout.screenX,
    paddingBottom: theme.spacing[10],
    gap: theme.spacing[4],
  },
  title: {
    color: theme.colors.text,
  },
  panel: {
    gap: theme.spacing[4],
  },
  bodyText: {
    fontSize: theme.typography.body.fontSize,
    lineHeight: theme.typography.body.lineHeight,
    color: theme.colors.text,
  },
});
