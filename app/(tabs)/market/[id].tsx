import { useTimedMessage } from "../../../src/hooks/useTimedMessage";
import { alertApiError } from "../../../src/lib/alertApiError";
import { ErrorText } from "@/components/ui/error-text";
import { AppIcon } from "@/components/ui/app-icon";
import { StatusBar } from "expo-status-bar";
import { useIsFocused, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, RefreshControl, useWindowDimensions, View } from "react-native";
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Screen } from "../../../src/components/layout/Screen";
import {
  GroupActionSheet,
  type GroupSheetAction,
} from "../../../src/components/group/GroupActionSheet";
import {
  AppText,
  Avatar,
  ConfirmDialog,
  RadioSheet,
  ErrorState,
  Toast,
  GlassTopBar,
  ImageViewer,
  MotionPressable,
  PlaceCard,
  Skeleton,
  useGlassTopBarScroll,
} from "../../../src/components/ui";
import { theme } from "../../../src/constants/theme";
import {
  useAndroidBottomInset,
  withBottomInset,
} from "../../../src/hooks/useAndroidBottomInset";
import {
  ReportSheet,
  type ReportTarget,
} from "../../../src/components/report/ReportSheet";
import {
  useDeleteMarketPost,
  useMarketCategories,
  useMarketDetail,
  useUpdateMarketStatus,
} from "../../../src/hooks/useMarket";
import { type MarketStatus } from "../../../src/types/market";
import {
  CommentsSection,
  StatusBanner,
} from "../../../src/components/market/detail/MarketDetailParts";
import {
  COMMENT_ERROR_BOTTOM,
  MARKET_HEADER_HEIGHT,
  styles,
} from "../../../src/components/market/detail/marketDetailStyles";
import {
  MarketHeaderChipContent,
  headerFadeProgress,
} from "../../../src/components/market/detail/MarketHeaderChipContent";
import {
  MarketCommentComposer,
  MarketCommentDialogs,
} from "../../../src/components/market/detail/MarketCommentComposer";
import { MarketHero } from "../../../src/components/market/detail/MarketHero";
import { useMarketCommentComposer } from "../../../src/components/market/detail/useMarketCommentComposer";
import { NoScrollEdge } from "../../../src/components/ui/no-scroll-edge";
import { useRouteBase } from "../../../src/lib/routeBase";
import { usePullRefresh } from "../../../src/hooks/usePullRefresh";
import { formatRelativeTime } from "../../../src/lib/relativeTime";
import { isQueryFailed } from "../../../src/lib/queryState";

/** 아래 댓글 입력창 높이(위 24 + 칸 52 + 아래 24). */
const COMPOSER_HEIGHT = 100;

const STATUS_OPTIONS: readonly {
  value: MarketStatus;
  label: string;
  description: string;
}[] = [
  {
    value: "sharing",
    label: "나눔중",
    description: "누구나 댓글로 신청할 수 있어요",
  },
  { value: "reserved", label: "예약중", description: "받을 분이 정해졌어요" },
  { value: "done", label: "나눔완료", description: "나눔이 끝났어요" },
];

export default function MarketDetailScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const routeBase = useRouteBase();
  const id = params.id ?? "1";
  const detail = useMarketDetail(id);
  const categories = useMarketCategories();
  const composer = useMarketCommentComposer(id, detail.data);
  const deletePost = useDeleteMarketPost(id);
  const updateStatus = useUpdateMarketStatus(id);
  // 상태 변경 시트에서 고른 값. null 이면 시트가 닫혀 있다.
  const [statusDraft, setStatusDraft] = useState<MarketStatus | null>(null);
  const [showDelete, setShowDelete] = useState(false);
  const [showManageSheet, setShowManageSheet] = useState(false);
  const [showOtherSheet, setShowOtherSheet] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [reportedMessage, setReportedMessage] = useTimedMessage();
  // 로딩·오류 화면은 사진이 없으니 다른 상세와 같은 유리 상단바를 쓴다
  const pull = usePullRefresh(() => detail.refetch());
  const glass = useGlassTopBarScroll();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const androidBottomInset = useAndroidBottomInset();
  const { width } = useWindowDimensions();
  const [isPastHero, setIsPastHero] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const heroThreshold = Math.max(
    width - (insets.top + MARKET_HEADER_HEIGHT),
    1,
  );
  // 사진이 끝나 가는 상단바 높이만큼 스크롤하는 동안 상단바 배경이 서서히 나타나고,
  // 알약 바탕은 빠지며 글자는 흰색 → 본문색으로 바뀐다. 버튼 자리·크기는 그대로다.
  const scrollY = useSharedValue(0);
  const fadeLength = MARKET_HEADER_HEIGHT;
  const headerProgress = useDerivedValue(() =>
    headerFadeProgress(scrollY.value, heroThreshold, fadeLength),
  );
  const headerBarStyle = useAnimatedStyle(() => ({
    opacity: headerProgress.value,
  }));
  const isFocused = useIsFocused();
  // 스크롤은 UI 스레드에서 받아 JS 가 바쁠 때도 상단바가 끊기지 않게 한다
  const onPageScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.set(event.contentOffset.y);
    },
  });
  // 상단바 배경이 반쯤 깔리면 상태 바 글자도 어둡게 바꾼다
  const pastHeroAt = heroThreshold - MARKET_HEADER_HEIGHT / 2;
  useAnimatedReaction(
    () => scrollY.value >= pastHeroAt,
    (past, previous) => {
      if (past !== previous) runOnJS(setIsPastHero)(past);
    },
    [pastHeroAt],
  );

  if (detail.isPending) {
    return (
      <Screen scroll={false} padded={false} applyTopInset={false}>
        <View style={[styles.loading, glass.belowBarStyle]}>
          <Skeleton width="100%" height={360} radius={0} />
          <View style={styles.loadingBody}>
            <Skeleton width="45%" height={18} />
            <Skeleton width="88%" height={24} />
            <Skeleton width="100%" height={80} />
          </View>
        </View>
        <GlassTopBar
          title="나눔"
          back
          onBack={() => router.back()}
          testID="market-detail-top-bar"
        />
      </Screen>
    );
  }

  if (isQueryFailed(detail) || !detail.data) {
    return (
      <Screen
        padded={false}
        scroll={false}
        applyTopInset={false}
        testID="screen-market-detail-error"
      >
        <View
          style={[styles.centeredError, glass.belowBarStyle]}
          testID="market-detail-error-center"
        >
          <ErrorState
            message="나눔 글을 불러오지 못했어요. 다시 시도해주세요."
            onRetry={() => detail.refetch()}
          />
        </View>
        <GlassTopBar
          title="나눔"
          back
          onBack={() => router.back()}
          testID="market-detail-top-bar"
        />
      </Screen>
    );
  }

  const market = detail.data;
  // 이름은 서버 카테고리 목록에서 찾는다. 목록을 못 받으면 배지를 숨긴다
  const categoryName = market
    ? categories.data?.find((item) => item.code === market.categoryCode)?.name
    : undefined;
  const isOwn = market.isMine;
  const status = market.status;
  const isReserved = status === "reserved";
  const isDone = status === "done";
  const authorName = market.authorName;
  const onDeletePost = () => {
    setShowDelete(true);
  };
  const onConfirmStatus = () => {
    if (!statusDraft || statusDraft === status) {
      setStatusDraft(null);
      return;
    }
    updateStatus.mutate(statusDraft, {
      onSuccess: () => setStatusDraft(null),
      onError: (error) => {
        alertApiError(
          "상태 변경 실패",
          error,
          {},
          "상태를 바꾸지 못했어요. 다시 시도해주세요.",
        );
      },
    });
  };
  // 글쓴이 관리 동작. 나눔완료 글은 수정하지 않는다. 삭제는 맨 아래 빨간색.
  const manageActions: GroupSheetAction[] = [
    ...(!isDone
      ? [
          {
            key: "edit",
            label: "수정",
            icon: "edit",
            onPress: () =>
              router.push({
                pathname: "/modal/market-new",
                params: { id: market.id },
              }),
          } satisfies GroupSheetAction,
        ]
      : []),
    {
      key: "status",
      label: "상태 변경",
      icon: "sync-alt",
      onPress: () => setStatusDraft(status),
    },
    {
      key: "delete",
      label: "삭제",
      icon: "delete-outline",
      danger: true,
      onPress: onDeletePost,
    },
  ];
  const onConfirmDeletePost = () => {
    deletePost.mutate(undefined, {
      onSuccess: () => {
        setShowDelete(false);
        // 마이페이지에서 열었으면 활동 내역으로 돌아간다.
        if (routeBase) router.back();
        else router.replace("/market");
      },
      onError: () => {
        setShowDelete(false);
        Alert.alert(
          "삭제 실패",
          "나눔 글을 삭제하지 못했어요. 다시 시도해주세요.",
        );
      },
    });
  };

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        {/* 사진 위에서는 상태 바도 흰색. 이 화면이 보일 때만 바꾼다(다른 화면은 전역 dark) */}
        {isFocused ? <StatusBar style={isPastHero ? "dark" : "light"} /> : null}
        {/* 사진 위에서는 뒤로·관리 알약만 띄우고, 사진을 지나면 상단바 배경이 서서히 깔린다. 빈 자리는 아래 본문이 눌리게 둔다 */}
        <View
          pointerEvents="box-none"
          testID="market-detail-sticky-header"
          style={[
            styles.stickyHeader,
            insets.top > 0
              ? {
                  paddingTop: insets.top,
                  height: insets.top + MARKET_HEADER_HEIGHT,
                }
              : null,
          ]}
        >
          <Animated.View
            pointerEvents="none"
            style={[styles.stickyHeaderBar, headerBarStyle]}
            testID="market-detail-header-bar"
          />
          <MotionPressable
            accessibilityLabel="뒤로"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => router.back()}
            style={[styles.backButton, styles.headerChip, styles.backChip]}
            testID="market-detail-back"
          >
            <MarketHeaderChipContent progress={headerProgress} align="start">
              {(tint, tone) => (
                <>
                  <AppIcon name="chevron-left" size={24} color={tint} />
                  <AppText variant="label" weight="semibold" tone={tone}>
                    뒤로
                  </AppText>
                </>
              )}
            </MarketHeaderChipContent>
          </MotionPressable>
          {/* 내 글은 관리(수정·상태·삭제), 남의 글은 신고. 둘 다 같은 ⋯ 버튼에서 메뉴로 연다(앱 심사 1.2). */}
          <MotionPressable
            accessibilityLabel={isOwn ? "나눔 글 관리" : "나눔 글 메뉴"}
            accessibilityRole="button"
            hitSlop={8}
            onPress={() =>
              isOwn ? setShowManageSheet(true) : setShowOtherSheet(true)
            }
            style={styles.moreButton}
            testID={isOwn ? "market-manage-button" : "market-more-button"}
          >
            <MarketHeaderChipContent progress={headerProgress} align="center">
              {(tint) => <AppIcon name="more-horiz" size={22} color={tint} />}
            </MarketHeaderChipContent>
          </MotionPressable>
        </View>

        <NoScrollEdge>
          <Animated.ScrollView
            contentContainerStyle={withBottomInset(
              styles.content,
              androidBottomInset,
            )}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl
                refreshing={pull.refreshing}
                onRefresh={pull.onRefresh}
                tintColor={theme.colors.primary}
                colors={[theme.colors.primary]}
                progressViewOffset={insets.top + MARKET_HEADER_HEIGHT}
              />
            }
            onScroll={onPageScroll}
            scrollEventThrottle={16}
            testID="market-detail-scroll"
          >
            <MarketHero market={market} onOpenPhoto={setViewerIndex} />

            {isReserved ? (
              <StatusBanner
                icon="schedule"
                title="예약중인 나눔이에요"
                text="다른 분과 수령 약속이 진행 중이에요"
                warn
              />
            ) : null}
            {isDone ? (
              <StatusBanner
                icon="check"
                title="나눔이 끝났어요"
                text="이 나눔 글은 더 이상 신청할 수 없어요"
              />
            ) : null}

            <View style={isDone ? styles.doneContent : null}>
              {/* 당근형: 글쓴이 한 줄 → 구분선 → 제목 → 회색 정보 한 줄 → 본문.
                예약중·나눔완료는 사진 위 표시와 안내 띠가 있어 상태 배지는 두지 않는다. */}
              <View style={styles.authorRow} testID="market-author-row">
                <Avatar name={authorName} size={36} />
                <AppText
                  variant="label"
                  weight="bold"
                  style={styles.authorText}
                >
                  {authorName}
                </AppText>
              </View>

              <View style={styles.article}>
                <AppText variant="heading">{market.title}</AppText>
                <AppText
                  variant="caption"
                  tone="muted"
                  weight="regular"
                  style={styles.meta}
                  testID="market-meta"
                >
                  {[
                    categoryName,
                    market.conditionLabel,
                    formatRelativeTime(market.createdAt),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </AppText>
                <AppText variant="body" style={styles.body}>
                  {market.content}
                </AppText>
              </View>

              {market.location ? (
                <PlaceCard
                  value={market.location}
                  testID="market-place"
                  style={styles.placeBeforeComments}
                />
              ) : null}

              <CommentsSection
                isPostMine={isOwn}
                afterPlace={Boolean(market.location)}
                comments={market.comments}
                onReply={isDone ? undefined : composer.onReply}
                onEdit={isDone ? undefined : composer.onEdit}
                onDelete={composer.setDeleteTarget}
                onReport={(target) =>
                  setReportTarget({ type: "SHARE_COMMENT", id: target.id })
                }
              />
            </View>
          </Animated.ScrollView>
        </NoScrollEdge>

        <MarketCommentComposer
          composer={composer}
          isOwn={isOwn}
          isDone={isDone}
        />
        {composer.isError ? (
          <ErrorText
            weight="regular"
            style={[
              styles.commentError,
              androidBottomInset
                ? { bottom: COMMENT_ERROR_BOTTOM + androidBottomInset }
                : null,
            ]}
          >
            댓글을 처리하지 못했어요.
          </ErrorText>
        ) : null}
        <RadioSheet
          visible={statusDraft !== null}
          title="나눔 상태 변경"
          options={STATUS_OPTIONS.map((option) => ({
            ...option,
            disabled: option.value === status,
          }))}
          value={statusDraft ?? status}
          onValueChange={(value) => setStatusDraft(value as MarketStatus)}
          confirmText="변경하기"
          confirmDisabled={
            updateStatus.isPending || !statusDraft || statusDraft === status
          }
          onClose={() => setStatusDraft(null)}
          onConfirm={onConfirmStatus}
        />
        <ReportSheet
          target={reportTarget}
          onClose={() => setReportTarget(null)}
          onReported={() => {
            setReportTarget(null);
            setReportedMessage("신고가 접수됐어요. 확인 후 조치할게요.");
          }}
        />
        {/* 아래 댓글 입력창(위아래 24 + 칸 52)을 덮지 않게 그 위에 띄운다. */}
        <Toast
          message={reportedMessage}
          offset={COMPOSER_HEIGHT + androidBottomInset + 12}
        />
        <GroupActionSheet
          visible={showOtherSheet}
          title="나눔 글"
          actions={[
            {
              key: "report",
              label: "신고하기",
              icon: "outlined-flag",
              onPress: () => setReportTarget({ type: "SHARE", id: market.id }),
            },
          ]}
          onClose={() => setShowOtherSheet(false)}
          testID="market-other-sheet"
        />
        <GroupActionSheet
          visible={showManageSheet}
          title="나눔 글 관리"
          actions={manageActions}
          onClose={() => setShowManageSheet(false)}
          testID="market-manage-sheet"
        />
        <MarketCommentDialogs composer={composer} />
        <ConfirmDialog
          visible={showDelete}
          loading={deletePost.isPending}
          title="나눔 글을 삭제할까요?"
          message="삭제하면 댓글도 함께 사라지고 되돌릴 수 없어요."
          confirmText="삭제"
          danger
          onCancel={() => setShowDelete(false)}
          onConfirm={onConfirmDeletePost}
        />
        {market.images && market.images.length > 0 ? (
          <ImageViewer
            visible={viewerIndex !== null}
            images={market.images}
            initialIndex={viewerIndex ?? 0}
            onClose={() => setViewerIndex(null)}
          />
        ) : null}
      </View>
    </Screen>
  );
}
