import { ProgressBar } from "@/components/ui/progress-bar";
import { prayerApiErrorMessages } from "../../../src/constants/apiErrorMessages";
import { getApiErrorMessage } from "../../../src/lib/apiErrorMessage";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, FlatList, RefreshControl, View } from "react-native";
import { Screen } from "../../../src/components/layout/Screen";
import {
  AppText,
  Badge,
  Button,
  Card,
  ErrorState,
  FloatingBottomBar,
  GlassTopBar,
  LoadMoreFooter,
  Skeleton,
  useGlassTopBarScroll,
  UnderlineTabs,
} from "../../../src/components/ui";
import { theme } from "../../../src/constants/theme";
import {
  usePrayerAnswers,
  usePrayerCohortStatus,
  usePrayerTopicBoard,
  useTogglePrayerCompletion,
} from "../../../src/hooks/usePrayers";
import {
  formatPrayerDate,
  formatPrayerRoomDayPeriod,
} from "../../../src/services/prayerMapper";
import {
  AnswerItem,
  AnswersEmpty,
  PrayerPanel,
  StatusPanel,
  toAnswerItem,
  type PrayerItemData,
  type TabKey,
} from "../../../src/components/prayer/detail/PrayerDetailParts";
import { styles } from "../../../src/components/prayer/detail/prayerDetailStyles";
import { NoScrollEdge } from "../../../src/components/ui/no-scroll-edge";
import { isQueryFailed } from "../../../src/lib/queryState";

/** 응답 탭에서 끝까지 이만큼 남으면 다음 응답을 받는다. */
const ANSWERS_LOAD_MORE_DISTANCE = 400;

const tabs: readonly { key: TabKey; label: string }[] = [
  { key: "pray", label: "기도" },
  { key: "answers", label: "응답" },
  { key: "status", label: "현황" },
];

function routeId(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

type PrayerDetailRow =
  | { kind: "tabs" }
  | { kind: "answer"; key: string | number; item: PrayerItemData };

export default function PrayerDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = routeId(params.id);
  const [completedOverride, setCompletedOverride] = useState<boolean | null>(
    null,
  );

  const [activeTab, setActiveTab] = useState<TabKey>("pray");
  // 탭 줄이 스크롤 안에서 위에 붙으므로(stickyHeaderIndices) 본문은 상단바 뒤로 지나가지 않는다.
  const glass = useGlassTopBarScroll({ floating: false });

  const toggleCompletion = useTogglePrayerCompletion(id ?? "1");
  const statusQuery = usePrayerCohortStatus(id);
  const boardQuery = usePrayerTopicBoard();
  // 응답 탭은 최근 2주 응답(board.recentAnswers)이 아니라 응답 전체를 최신순으로 이어 받는다
  const answers = usePrayerAnswers({ enabled: activeTab === "answers" });
  const loadMoreAnswers = () => {
    if (answers.hasNextPage && !answers.isFetchingNextPage) {
      void answers.fetchNextPage();
    }
  };

  // 당겨서 새로고침: 사람이 당겼을 때만 표시한다(백그라운드 갱신에는 표시하지 않음)
  const [isPullRefreshing, setIsPullRefreshing] = useState(false);
  const refreshAll = async () => {
    setIsPullRefreshing(true);
    try {
      await Promise.all([
        statusQuery.refetch(),
        boardQuery.refetch(),
        activeTab === "answers" ? answers.refresh() : undefined,
      ]);
    } finally {
      setIsPullRefreshing(false);
    }
  };

  const room = statusQuery.data;
  const board = boardQuery.data;
  // 게시판 조회가 실패하면 빈 목록이 아니라 오류로 보여준다(기도제목·응답 탭 공통)
  const boardFailed = boardQuery.isError && !board;
  const boardError = boardFailed ? (
    <ErrorState
      message="기도제목을 불러오지 못했어요. 다시 시도해주세요."
      onRetry={() => void boardQuery.refetch()}
    />
  ) : null;
  const statusFailed = statusQuery.isError && !room;

  // 처음 받는 중에는 빈 화면·기본 제목("기도방")을 잠깐 보이지 않고 자리 상자를 보인다
  const statusLoading = Boolean(id) && statusQuery.isPending;
  const boardLoading = boardQuery.isPending;
  const roomTitle = statusLoading ? "" : room?.cohortName || "기도방";
  const { day, period } = formatPrayerRoomDayPeriod(room?.yoil, room?.timeSlot);
  // 서버가 이번 주에 완료할 수 없다고 하면 버튼을 막는다(null 은 막지 않는다).
  const completionBlocked = room?.canComplete === false;

  const isCompleted = completedOverride ?? (room ? room.myCompleted : false);

  const totalMembers = room?.totalMembers ?? 0;
  const completedCount = room?.completedCount ?? 0;
  const pendingCount = room?.notCompletedCount ?? 0;
  const completionRate = room?.completionRate ?? 0;

  const urgentItems: readonly PrayerItemData[] =
    board?.emergency && board.emergency.length > 0
      ? board.emergency.map((t) => ({
          category: t.categoryName || "긴급",
          title: t.title,
          author: t.writerName || "성도",
          text: t.content,
          when: formatPrayerDate(t.receivedAt ?? t.createdAt),
          urgent: true,
        }))
      : [];

  const ongoingItems: readonly PrayerItemData[] =
    board?.ongoing && board.ongoing.length > 0
      ? board.ongoing.map((t) => ({
          category: t.categoryName || "일반",
          title: t.title,
          author: t.writerName || "성도",
          text: t.content,
          when: formatPrayerDate(t.receivedAt ?? t.createdAt),
        }))
      : [];

  const answerItems: readonly PrayerItemData[] =
    answers.items.map(toAnswerItem);

  const completedPeople =
    room?.completed && room.completed.length > 0
      ? room.completed.map((m) => m.userName)
      : [];

  const pendingPeople =
    room?.notCompleted && room.notCompleted.length > 0
      ? room.notCompleted.map((m) => m.userName)
      : [];

  // 요약 카드(머리) → 탭 줄 → 응답 카드. 응답은 계속 늘어나므로 보이는 카드만 그린다.
  const showAnswers =
    activeTab === "answers" && !answers.isPending && !isQueryFailed(answers);
  const rows: PrayerDetailRow[] = [
    { kind: "tabs" },
    ...(showAnswers
      ? answerItems.map((item, index) => ({
          kind: "answer" as const,
          key: answers.items[index].id,
          item,
        }))
      : []),
  ];

  const topicCount = urgentItems.length + ongoingItems.length;
  const isPrayEmpty = topicCount === 0;
  const isStatusEmpty =
    completedPeople.length === 0 && pendingPeople.length === 0;
  const isAnswersEmpty = answerItems.length === 0;

  const handleToggleCompletion = () => {
    if (id) {
      toggleCompletion.mutate(Boolean(isCompleted), {
        onError: (err) => {
          Alert.alert(
            "기도 완료 실패",
            getApiErrorMessage(
              err,
              prayerApiErrorMessages,
              "기도 완료를 처리하지 못했어요. 다시 시도해주세요.",
            ),
          );
        },
      });
    } else {
      setCompletedOverride((prev) => !(prev ?? isCompleted));
    }
  };

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        {/* 요약 카드는 함께 올라가고, 탭 줄(자식 1번)만 위에 고정한다 (BUG-32) */}
        <NoScrollEdge>
          <FlatList
            {...glass.scrollProps}
            data={rows}
            keyExtractor={(row) =>
              row.kind === "tabs" ? "tabs" : `answer-${row.key}`
            }
            renderItem={({ item: row, index }) =>
              row.kind === "tabs" ? (
                <View style={styles.stickyTabs} testID="prayer-detail-tabs">
                  <UnderlineTabs
                    items={tabs}
                    active={activeTab}
                    onChange={setActiveTab}
                  />
                </View>
              ) : (
                <View
                  style={[
                    styles.answerRow,
                    index === 1 ? styles.answerRowFirst : null,
                  ]}
                >
                  <AnswerItem item={row.item} />
                </View>
              )
            }
            initialNumToRender={8}
            maxToRenderPerBatch={8}
            windowSize={7}
            style={glass.belowBarStyle}
            stickyHeaderIndices={[1]}
            contentContainerStyle={[
              styles.scrollContent,
              activeTab === "pray" ? styles.bodyWithAction : null,
            ]}
            refreshControl={
              <RefreshControl
                refreshing={isPullRefreshing}
                onRefresh={() => void refreshAll()}
                tintColor={theme.colors.primary}
                colors={[theme.colors.primary]}
              />
            }
            // 응답 탭은 끝에 가까워지면 다음 응답을 이어 받는다
            onScroll={
              activeTab === "answers"
                ? ({ nativeEvent }) => {
                    const { layoutMeasurement, contentOffset, contentSize } =
                      nativeEvent;
                    if (
                      // 실패한 쪽은 목록 끝 [다시 시도]로만 다시 부른다.
                      !answers.isFetchNextPageError &&
                      layoutMeasurement.height + contentOffset.y >=
                        contentSize.height - ANSWERS_LOAD_MORE_DISTANCE
                    ) {
                      loadMoreAnswers();
                    }
                  }
                : undefined
            }
            scrollEventThrottle={100}
            testID="prayer-detail-scroll"
            ListHeaderComponent={
              <View style={styles.heroSection}>
                {/* 요약: 남은 기도제목 수와 내 이번 주 완료 상태를 한 줄로 */}
                {statusLoading || boardLoading ? (
                  <Card variant="view" style={styles.heroCard}>
                    <Skeleton width="60%" height={24} />
                    <Skeleton width="100%" height={18} />
                  </Card>
                ) : (
                  <Card variant="view" style={styles.heroCard}>
                    <View style={styles.heroRow}>
                      <AppText
                        variant="body"
                        weight="bold"
                        style={styles.heroTitle}
                        testID="prayer-detail-topic-count"
                      >
                        {board ? `기도제목 ${topicCount}개` : "이번 주 기도"}
                      </AppText>
                      <View style={styles.badges}>
                        {urgentItems.length > 0 ? (
                          <Badge
                            tone="danger"
                            icon="warning-amber"
                          >{`긴급 ${urgentItems.length}건`}</Badge>
                        ) : null}
                        {room ? (
                          <Badge
                            tone={isCompleted ? "info" : "warning"}
                            icon={isCompleted ? "check" : undefined}
                          >
                            {isCompleted ? "완료" : "완료 전"}
                          </Badge>
                        ) : null}
                      </View>
                    </View>

                    {statusFailed &&
                    activeTab === "status" ? null : statusFailed ? (
                      // 못 받았는데 "0명 / 0명"이라고 하지 않는다(현황 탭은 아래 본문이 같은 오류를 알린다)
                      <ErrorState
                        size="section"
                        error={statusQuery.error}
                        onRetry={() => void statusQuery.refetch()}
                        testID="prayer-detail-progress-error"
                      />
                    ) : (
                      <ProgressBar
                        label={`이번 주 완료 ${completedCount}명 / ${totalMembers}명`}
                        value={completionRate}
                        testID="prayer-detail-progress"
                      />
                    )}
                  </Card>
                )}
              </View>
            }
            ListFooterComponentStyle={styles.bodyFill}
            ListFooterComponent={
              <View style={styles.body}>
                {(
                  activeTab === "status"
                    ? statusLoading
                    : activeTab === "answers"
                      ? answers.isPending
                      : boardLoading
                ) ? (
                  <View style={styles.skeleton} testID="prayer-detail-skeleton">
                    <Skeleton width={120} height={24} />
                    <Skeleton width="100%" height={120} />
                    <Skeleton width="100%" height={120} />
                  </View>
                ) : activeTab === "status" && statusFailed ? (
                  <ErrorState
                    size="section"
                    error={statusQuery.error}
                    onRetry={() => void statusQuery.refetch()}
                    testID="prayer-status-error"
                  />
                ) : activeTab === "status" ? (
                  <StatusPanel
                    empty={isStatusEmpty}
                    completedCount={completedCount}
                    pendingCount={pendingCount}
                    completionRate={completionRate}
                    completedPeople={completedPeople}
                    pendingPeople={pendingPeople}
                    day={day}
                    period={period}
                  />
                ) : activeTab === "answers" && isQueryFailed(answers) ? (
                  <ErrorState
                    message="기도 응답을 불러오지 못했어요. 다시 시도해주세요."
                    error={answers.error}
                    onRetry={() => void answers.refetch()}
                    testID="prayer-answers-error"
                  />
                ) : activeTab === "answers" ? (
                  isAnswersEmpty ? (
                    <AnswersEmpty />
                  ) : (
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
                      onRetry={loadMoreAnswers}
                      testID="prayer-answers-load-more"
                    />
                  )
                ) : boardError ? (
                  boardError
                ) : (
                  <PrayerPanel
                    empty={isPrayEmpty}
                    urgent={urgentItems}
                    progress={ongoingItems}
                  />
                )}
              </View>
            }
          />
        </NoScrollEdge>

        {/* 이번 주 기도 완료는 여기서만 누른다(기도 탭 첫 화면에는 없음). 기도제목이 없어도 완료할 수 있다 */}
        {activeTab === "pray" && room ? (
          <FloatingBottomBar testID="prayer-detail-bottom-bar">
            {completionBlocked ? (
              <AppText
                variant="caption"
                tone="muted"
                weight="regular"
                style={styles.completeHint}
                testID="prayer-detail-complete-hint"
              >
                지금은 기도 완료를 처리할 수 없는 주예요.
              </AppText>
            ) : null}
            <Button
              disabled={toggleCompletion.isPending || completionBlocked}
              icon="check"
              loading={toggleCompletion.isPending}
              onPress={handleToggleCompletion}
              size="lg"
              testID="prayer-detail-complete"
              variant={isCompleted ? "secondary" : "primary"}
            >
              {isCompleted ? "이번 주 기도 완료됨" : "이번 주 기도 완료"}
            </Button>
          </FloatingBottomBar>
        ) : null}
        <GlassTopBar
          title={roomTitle}
          back
          onBack={() => router.back()}
          testID="prayer-detail-top-bar"
        />
      </View>
    </Screen>
  );
}
