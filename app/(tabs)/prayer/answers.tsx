import { useRef } from "react";
import { BlurTargetView } from "expo-blur";
import { useRouter } from "expo-router";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { Screen } from "../../../src/components/layout/Screen";
import {
  AnswerItem,
  EmptyMessage,
  toAnswerItem,
} from "../../../src/components/prayer/detail/PrayerDetailParts";
import {
  ErrorState,
  LoadMoreFooter,
  Skeleton,
  GlassTopBar,
  useGlassTopBarScroll,
} from "../../../src/components/ui";
import { theme } from "../../../src/constants/theme";
import { usePrayerAnswers } from "../../../src/hooks/usePrayers";
import { NoScrollEdge } from "../../../src/components/ui/no-scroll-edge";
import { usePullRefresh } from "../../../src/hooks/usePullRefresh";

/** 응답완료된 기도제목 전체(최신순). 기도방 상세 응답 탭의 "응답 전체 보기" 에서 연다. */
export default function PrayerAnswersScreen() {
  const router = useRouter();
  const answers = usePrayerAnswers();
  const blurTarget = useRef<View | null>(null);
  const pull = usePullRefresh(() => answers.refetch());
  const glass = useGlassTopBarScroll({
    contentPaddingTop: theme.spacing[2],
    refreshable: true,
  });

  const body = answers.isPending ? (
    <View
      style={[styles.list, styles.skeleton, glass.belowBarStyle]}
      testID="prayer-answers-skeleton"
    >
      {[0, 1, 2].map((key) => (
        <Skeleton key={key} width="100%" height={132} />
      ))}
    </View>
  ) : answers.isError ? (
    <View style={glass.belowBarStyle}>
      <ErrorState
        message="기도 응답을 불러오지 못했어요. 다시 시도해주세요."
        error={answers.error}
        onRetry={() => void answers.refetch()}
      />
    </View>
  ) : (
    <NoScrollEdge>
      <FlatList
        testID="prayer-answers-list"
        data={answers.items}
        keyExtractor={(topic) => String(topic.id)}
        renderItem={({ item }) => <AnswerItem item={toAnswerItem(item)} />}
        {...glass.scrollProps}
        contentContainerStyle={[styles.list, glass.contentStyle]}
        refreshControl={
          <RefreshControl
            refreshing={pull.refreshing}
            onRefresh={pull.onRefresh}
            tintColor={theme.colors.primary}
            progressViewOffset={glass.progressViewOffset}
          />
        }
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (answers.hasNextPage && !answers.isFetchingNextPage) {
            void answers.fetchNextPage();
          }
        }}
        ListEmptyComponent={
          <EmptyMessage
            icon="check-circle"
            title="응답완료된 기도제목이 없어요"
            desc="응답완료된 기도제목이 최신순으로 여기에 보여요."
          />
        }
        ListFooterComponent={
          answers.items.length > 0 ? (
            <LoadMoreFooter
              state={
                answers.isFetchingNextPage
                  ? "loading"
                  : answers.isFetchNextPageError
                    ? "error"
                    : answers.hasNextPage
                      ? "idle"
                      : "end"
              }
              onRetry={() => void answers.fetchNextPage()}
              testID="prayer-answers-load-more"
            />
          ) : null
        }
      />
    </NoScrollEdge>
  );

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <BlurTargetView ref={blurTarget} style={styles.root}>
        {body}
      </BlurTargetView>
      <GlassTopBar
        title="기도 응답"
        back
        onBack={() => router.back()}
        blurTarget={blurTarget}
        testID="prayer-answers-top-bar"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  skeleton: { paddingTop: theme.spacing[2] },
  list: {
    gap: theme.spacing[3],
    paddingHorizontal: theme.layout.screenX,
    paddingBottom: theme.spacing[10],
  },
});
