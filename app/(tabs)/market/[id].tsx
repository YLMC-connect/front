import { AppIcon } from "@/components/ui/app-icon";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useIsFocused, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Pressable,
  RefreshControl,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { TextInput } from "@/components/ui/text";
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
  VisualThumb,
  useGlassTopBarScroll,
} from "../../../src/components/ui";
import { theme } from "../../../src/constants/theme";
import { getApiErrorMessage } from "../../../src/lib/apiErrorMessage";
import {
  useAndroidBottomInset,
  withBottomInset,
} from "../../../src/hooks/useAndroidBottomInset";
import {
  ReportSheet,
  type ReportTarget,
} from "../../../src/components/report/ReportSheet";
import {
  useCreateMarketComment,
  useDeleteMarketComment,
  useDeleteMarketPost,
  useMarketCategories,
  useMarketDetail,
  useUpdateMarketStatus,
  useUpdateMarketComment,
} from "../../../src/hooks/useMarket";
import {
  MARKET_COMMENT_MAX_LENGTH,
  type MarketDetailComment,
  type MarketStatus,
} from "../../../src/types/market";
import {
  CarouselSlide,
  CenterBadge,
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
import { NoScrollEdge } from "../../../src/components/ui/no-scroll-edge";
import { useRouteBase } from "../../../src/lib/routeBase";
import { usePullRefresh } from "../../../src/hooks/usePullRefresh";
import { formatRelativeTime } from "../../../src/lib/relativeTime";
import { isQueryFailed } from "../../../src/lib/queryState";

/** 알림이 떠 있는 시간. 다른 화면(`group/[id]`)과 맞춘다. */
const TOAST_MS = 2400;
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
  const createComment = useCreateMarketComment(id);
  const updateComment = useUpdateMarketComment(id);
  const deleteComment = useDeleteMarketComment(id);
  const deletePost = useDeleteMarketPost(id);
  const updateStatus = useUpdateMarketStatus(id);
  // 상태 변경 시트에서 고른 값. null 이면 시트가 닫혀 있다.
  const [statusDraft, setStatusDraft] = useState<MarketStatus | null>(null);
  const [comment, setComment] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  // 답글을 다는 최상위 댓글. null 이면 새 댓글(글쓴이는 새 댓글을 못 쓴다).
  const [replyTarget, setReplyTarget] = useState<MarketDetailComment | null>(
    null,
  );
  const commentInputRef = useRef<TextInput>(null);
  const [showDelete, setShowDelete] = useState(false);
  // 지울 댓글. null 이면 확인 창이 닫혀 있다.
  const [deleteCommentTarget, setDeleteCommentTarget] =
    useState<MarketDetailComment | null>(null);
  // 쓰던 글을 지워도 되는지 묻는 중. 지우면 이어서 할 동작(답글·수정)을 담는다.
  const [draftGuard, setDraftGuard] = useState<{ run: () => void } | null>(
    null,
  );
  const [showManageSheet, setShowManageSheet] = useState(false);
  const [showOtherSheet, setShowOtherSheet] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [reportedMessage, setReportedMessage] = useState<string>();
  // 알림은 잠깐 보이고 사라진다. 다시 신고하면 앞 타이머를 지우고 새로 센다.
  useEffect(() => {
    if (!reportedMessage) return;
    const timer = setTimeout(() => setReportedMessage(undefined), TOAST_MS);
    return () => clearTimeout(timer);
  }, [reportedMessage]);
  // 로딩·오류 화면은 사진이 없으니 다른 상세와 같은 유리 상단바를 쓴다
  const pull = usePullRefresh(() => detail.refetch());
  const glass = useGlassTopBarScroll();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const androidBottomInset = useAndroidBottomInset();
  const { width } = useWindowDimensions();
  const [isPastHero, setIsPastHero] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const scrollX = useSharedValue(0);
  // 사진 장수 표시(1 / 3)용. 넘김이 멈출 때만 바꾼다.
  const [photoIndex, setPhotoIndex] = useState(0);
  const onHeroScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });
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
  const photoCount = market.images?.length ?? 0;
  const authorName = market.authorName;
  const isCommentPending = createComment.isPending || updateComment.isPending;
  // 글쓴이는 받은 댓글에 답글로만 대화한다(서버도 글쓴이의 새 댓글을 막는다)
  // 끝난 나눔은 지난 댓글만 보인다
  const canWriteComment =
    !isDone && (!isOwn || replyTarget !== null || editingCommentId !== null);
  const resetCommentErrors = () => {
    createComment.reset();
    updateComment.reset();
    deleteComment.reset();
  };
  const resetCommentComposer = () => {
    setComment("");
    setEditingCommentId(null);
    setReplyTarget(null);
    // 글쓴이는 답글을 마치면 쓸 곳이 없으므로 입력칸에 남은 포커스도 거둔다
    if (isOwn) commentInputRef.current?.blur();
  };
  const onSubmitComment = () => {
    if (!comment.trim() || !canWriteComment) return;
    resetCommentErrors();
    if (editingCommentId) {
      updateComment.mutate(
        { commentId: editingCommentId, content: comment },
        { onSuccess: resetCommentComposer },
      );
      return;
    }
    createComment.mutate(
      { content: comment, parentId: replyTarget?.id },
      { onSuccess: resetCommentComposer },
    );
  };
  /** 쓰던 글이 지워지는 동작이면 먼저 묻고, 아니면 바로 한다. */
  const guardDraft = (run: () => void) => {
    const original = editingCommentId
      ? (market.comments
          .flatMap((item) => [item, ...(item.replies ?? [])])
          .find((item) => item.id === editingCommentId)?.content ?? "")
      : "";
    if (comment.trim() && comment !== original) setDraftGuard({ run });
    else run();
  };
  const startReply = (target: MarketDetailComment) => {
    setEditingCommentId(null);
    setReplyTarget(target);
    setComment("");
    commentInputRef.current?.focus();
  };
  const startEdit = (target: MarketDetailComment) => {
    setReplyTarget(null);
    setEditingCommentId(target.id);
    setComment(target.content ?? "");
    commentInputRef.current?.focus();
  };
  const onReplyComment = (target: MarketDetailComment) => {
    // 같은 댓글에 이미 답글을 쓰는 중이면 그대로 이어 쓴다
    if (replyTarget?.id === target.id) commentInputRef.current?.focus();
    else guardDraft(() => startReply(target));
  };
  const onEditComment = (target: MarketDetailComment) => {
    if (editingCommentId === target.id) commentInputRef.current?.focus();
    else guardDraft(() => startEdit(target));
  };
  const onDeleteComment = (target: MarketDetailComment) => {
    setDeleteCommentTarget(target);
  };
  const onConfirmDeleteComment = () => {
    const target = deleteCommentTarget;
    setDeleteCommentTarget(null);
    if (!target) return;
    resetCommentErrors();
    deleteComment.mutate(target.id, {
      onSuccess: () => {
        if (editingCommentId === target.id || replyTarget?.id === target.id) {
          resetCommentComposer();
        }
      },
    });
  };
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
        Alert.alert(
          "상태 변경 실패",
          getApiErrorMessage(
            error,
            {},
            "상태를 바꾸지 못했어요. 다시 시도해주세요.",
          ),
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
            <View style={[styles.hero, { height: width }]}>
              <Animated.ScrollView
                bounces={false}
                decelerationRate="fast"
                directionalLockEnabled
                disableIntervalMomentum
                horizontal
                nestedScrollEnabled
                onScroll={onHeroScroll}
                onMomentumScrollEnd={(event) =>
                  setPhotoIndex(
                    Math.round(
                      event.nativeEvent.contentOffset.x / Math.max(width, 1),
                    ),
                  )
                }
                pagingEnabled
                scrollEventThrottle={16}
                showsHorizontalScrollIndicator={false}
                snapToAlignment="start"
                snapToInterval={Math.max(width, 1)}
                testID="market-hero-carousel"
              >
                {market.images && market.images.length > 0
                  ? market.images.map((uri, index, images) => (
                      <CarouselSlide
                        key={`${uri}-${index}`}
                        index={index}
                        scrollX={scrollX}
                        width={width}
                      >
                        <Pressable
                          accessibilityHint="사진을 크게 봅니다"
                          accessibilityLabel={`${market.title} 사진 ${index + 1}/${images.length}`}
                          accessibilityRole="imagebutton"
                          onPress={() => setViewerIndex(index)}
                          testID={`market-hero-photo-${index}`}
                        >
                          <Image
                            resizeMode="cover"
                            source={{ uri }}
                            style={[styles.heroThumb, { width, height: width }]}
                          />
                        </Pressable>
                      </CarouselSlide>
                    ))
                  : [0, 1, 2].map((offset) => (
                      <CarouselSlide
                        key={offset}
                        index={offset}
                        scrollX={scrollX}
                        width={width}
                      >
                        <VisualThumb
                          size={width}
                          seed={market.thumbSeed + offset}
                          style={{ width, height: width, borderRadius: 0 }}
                        />
                      </CarouselSlide>
                    ))}
              </Animated.ScrollView>
              {/* 사진 위 헤더: 60% → 40% → 0% 어두운 그라데이션. 상태 표시줄·뒤로 버튼이 읽히게, 상단바 바로 아래(safe-top + 상단바 + 24)에서 사라진다 */}
              <LinearGradient
                colors={theme.scrim.photoHeader.colors}
                end={{ x: 0.5, y: 1 }}
                locations={theme.scrim.photoHeader.locations}
                pointerEvents="none"
                start={{ x: 0.5, y: 0 }}
                style={[
                  styles.heroScrim,
                  {
                    height:
                      insets.top + theme.size.topbarHeight + theme.spacing[6],
                  },
                ]}
                testID="market-hero-scrim"
              />
              {isReserved ? <CenterBadge label="예약중" /> : null}
              {isDone ? (
                <>
                  <View pointerEvents="none" style={styles.doneOverlay} />
                  <AppText
                    pointerEvents="none"
                    variant="display"
                    tone="inverse"
                    style={styles.doneHeroText}
                  >
                    나눔완료
                  </AppText>
                </>
              ) : null}
              {photoCount > 1 ? (
                <View
                  pointerEvents="none"
                  style={styles.photoCounter}
                  testID="market-photo-counter"
                >
                  <AppText variant="caption" weight="semibold" tone="inverse">
                    {`${Math.min(photoIndex, photoCount - 1) + 1} / ${photoCount}`}
                  </AppText>
                </View>
              ) : null}
            </View>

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
                onReply={isDone ? undefined : onReplyComment}
                onEdit={isDone ? undefined : onEditComment}
                onDelete={onDeleteComment}
                onReport={(target) =>
                  setReportTarget({ type: "SHARE_COMMENT", id: target.id })
                }
              />
            </View>
          </Animated.ScrollView>
        </NoScrollEdge>

        <KeyboardAvoidingView
          // 안드로이드도 padding: 화면 끝까지 그리는 지금은 시스템이 키보드만큼 화면을 줄여 주지 않는다.
          behavior="padding"
          pointerEvents="box-none"
          style={styles.composer}
        >
          <View
            pointerEvents="box-none"
            style={withBottomInset(styles.composerInner, androidBottomInset)}
          >
            <LinearGradient
              colors={[
                "rgba(246,247,249,0)",
                "rgba(246,247,249,0.78)",
                "rgba(246,247,249,0.96)",
              ]}
              locations={[0, 0.38, 1]}
              pointerEvents="none"
              style={StyleSheet.absoluteFill}
              testID="market-detail-composer-gradient"
            />
            {isDone ? (
              <View
                style={styles.composerClosed}
                testID="market-comment-closed"
              >
                <AppText variant="label" tone="muted">
                  나눔이 끝나 댓글을 쓸 수 없어요
                </AppText>
              </View>
            ) : (
              <View style={styles.composerField}>
                {editingCommentId || replyTarget ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={resetCommentComposer}
                    hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                    style={styles.cancelEdit}
                    testID="market-comment-cancel"
                  >
                    <AppText variant="label" weight="semibold">
                      {editingCommentId ? "수정 취소" : "답글 취소"}
                    </AppText>
                  </Pressable>
                ) : null}
                <TextInput
                  ref={commentInputRef}
                  testID="market-comment-input"
                  accessibilityLabel={
                    editingCommentId
                      ? "고칠 댓글 내용"
                      : replyTarget
                        ? "답글 내용"
                        : "댓글 내용"
                  }
                  // 글쓴이가 답글 대상을 고르지 않았으면 들어온 글자도 받지 않는다
                  value={canWriteComment ? comment : ""}
                  onChangeText={canWriteComment ? setComment : undefined}
                  editable={!isCommentPending && canWriteComment}
                  maxLength={MARKET_COMMENT_MAX_LENGTH}
                  placeholder={
                    editingCommentId
                      ? "댓글을 수정해주세요"
                      : replyTarget
                        ? `${replyTarget.authorName}님에게 답글 달기`
                        : isOwn
                          ? "받은 댓글에 '답글 달기'로 대화해요"
                          : "댓글을 입력해주세요"
                  }
                  placeholderTextColor={theme.colors.textMuted}
                  style={styles.commentInput}
                />
                <Pressable
                  testID="market-comment-submit"
                  accessibilityRole="button"
                  accessibilityLabel={
                    editingCommentId
                      ? "댓글 수정"
                      : replyTarget
                        ? "답글 등록"
                        : "댓글 등록"
                  }
                  onPress={onSubmitComment}
                  disabled={
                    !comment.trim() || isCommentPending || !canWriteComment
                  }
                  hitSlop={4}
                  style={styles.sendButton}
                >
                  {/* 알약 입력칸 안에 동그란 버튼을 또 넣지 않고, 무엇을 하는지 바로 읽히는 글자 버튼으로 둔다 */}
                  {isCommentPending ? (
                    <ActivityIndicator
                      size="small"
                      color={theme.colors.primary}
                    />
                  ) : (
                    <AppText
                      variant="label"
                      weight="semibold"
                      tone={
                        comment.trim() && canWriteComment ? "brand" : "muted"
                      }
                    >
                      {editingCommentId ? "수정" : "등록"}
                    </AppText>
                  )}
                </Pressable>
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
        {createComment.isError ||
        updateComment.isError ||
        deleteComment.isError ? (
          <AppText
            variant="label"
            tone="danger"
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            weight="regular"
            style={[
              styles.commentError,
              androidBottomInset
                ? { bottom: COMMENT_ERROR_BOTTOM + androidBottomInset }
                : null,
            ]}
          >
            댓글을 처리하지 못했어요.
          </AppText>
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
        <ConfirmDialog
          visible={draftGuard !== null}
          title="쓰던 글을 지울까요?"
          message="지금 쓰던 댓글은 저장되지 않아요."
          confirmText="지우기"
          cancelText="계속 쓰기"
          danger
          onCancel={() => setDraftGuard(null)}
          onConfirm={() => {
            const guard = draftGuard;
            setDraftGuard(null);
            guard?.run();
          }}
        />
        <ConfirmDialog
          visible={deleteCommentTarget !== null}
          title="댓글을 삭제할까요?"
          message={
            deleteCommentTarget?.replies?.length
              ? "삭제한 댓글은 되돌릴 수 없어요. 달린 답글은 그대로 남아요."
              : "삭제한 댓글은 되돌릴 수 없어요."
          }
          confirmText="삭제"
          danger
          onCancel={() => setDeleteCommentTarget(null)}
          onConfirm={onConfirmDeleteComment}
        />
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
