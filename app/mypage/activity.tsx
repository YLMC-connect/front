import { BlurTargetView } from "expo-blur";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState, useRef, type ReactNode } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import { Screen } from "../../src/components/layout/Screen";
import {
  AppText,
  Badge,
  Empty,
  ErrorState,
  FadeInList,
  ListSkeleton,
  LoadMoreFooter,
  ShareCard,
  ShareList,
  SHARE_ROW_PADDING_Y,
  GlassTopBar,
  useGlassTopBarScroll,
  UnderlineTabs,
} from "../../src/components/ui";
import { MotionPressable } from "../../src/components/ui/motion";
import { useGroupCategories } from "../../src/hooks/useGroups";
import { useMarketCategories } from "../../src/hooks/useMarket";
import {
  groupCategoryName,
  groupStatusLabel,
  groupStatusTone,
  isApprovedGroupStatus,
} from "../../src/services/groupMapper";
import { theme } from "../../src/constants/theme";
import { isQueryFailed, isQueryOffline } from "../../src/lib/queryState";
import {
  useMyActivityComments,
  useMyActivityGroups,
  useMyActivityPosts,
} from "../../src/hooks/useMyPageActivity";
import type {
  MyPageActivityComment,
  MyPageActivityGroup,
  MyPageActivityPost,
} from "../../src/types/mypage";
import { PageScrollView } from "../../src/components/ui/no-scroll-edge";
import { usePullRefresh } from "../../src/hooks/usePullRefresh";

/** 끝에서 이만큼 남으면 다음 쪽을 받는다. */
const LOAD_MORE_DISTANCE = 240;
/** 이보다 적으면 한눈에 다 보여 "마지막 활동이에요" 를 붙이지 않는다. */
const END_TEXT_MIN_ITEMS = 3;

type ActivityTab = "posts" | "comments" | "groups";

const tabs: readonly { key: ActivityTab; label: string }[] = [
  { key: "posts", label: "나눔 글" },
  { key: "comments", label: "댓글" },
  { key: "groups", label: "소모임·봉사" },
];

function tabOf(value: string | string[] | undefined): ActivityTab {
  const tab = Array.isArray(value) ? value[0] : value;
  if (tab === "comments" || tab === "groups") {
    return tab;
  }
  return "posts";
}

export default function ActivityScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [activeTab, setActiveTab] = useState<ActivityTab>(tabOf(params.tab));
  // 탭 이름 옆 개수를 함께 보이므로 세 목록의 첫 쪽을 모두 받는다. 나머지는 내리면 이어 받는다.
  const postsQuery = useMyActivityPosts();
  const commentsQuery = useMyActivityComments();
  const groupsQuery = useMyActivityGroups();
  const queries = {
    posts: postsQuery,
    comments: commentsQuery,
    groups: groupsQuery,
  };
  const activeQuery = queries[activeTab];
  const posts: readonly MyPageActivityPost[] = postsQuery.data?.items ?? [];
  const comments: readonly MyPageActivityComment[] =
    commentsQuery.data?.items ?? [];
  const groups: readonly MyPageActivityGroup[] = groupsQuery.data?.items ?? [];
  const loadMore = () => {
    if (activeQuery.hasNextPage && !activeQuery.isFetchingNextPage) {
      void activeQuery.fetchNextPage();
    }
  };
  // 소모임 카테고리 이름은 소모임 탭과 같은 목록에서 찾는다(못 받으면 기본 이름).
  const groupCategories = useGroupCategories();
  const marketCategories = useMarketCategories();
  // 탭 이름 옆 개수는 서버가 주는 전체 개수(totalElements)다. 이름의 일부처럼 읽히지 않게
  // 작은 숫자 배지로 따로 붙이고, 불러오기 전에는 붙이지 않는다.
  const tabItems = tabs.map((tab) => ({
    key: tab.key,
    label: tab.label,
    count: queries[tab.key].data?.total,
  }));
  // 줄을 누르면 원래 글·원글·소모임 상세로 간다.
  const openPost = (id: string) => router.push(`/mypage/market/${id}`);
  const openGroup = (id: string) => router.push(`/mypage/group/${id}`);
  const blurTarget = useRef<View | null>(null);
  const pull = usePullRefresh(() =>
    Promise.all([
      postsQuery.refresh(),
      commentsQuery.refresh(),
      groupsQuery.refresh(),
      groupCategories.refetch(),
      marketCategories.refetch(),
    ]),
  );
  const glass = useGlassTopBarScroll({
    contentPaddingTop: theme.spacing["3"],
  });

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        <BlurTargetView ref={blurTarget} style={styles.root}>
          <PageScrollView
            {...glass.scrollProps}
            contentContainerStyle={[styles.body, glass.contentStyle]}
            onScroll={({ nativeEvent }) => {
              const { contentOffset, contentSize, layoutMeasurement } =
                nativeEvent;
              const left =
                contentSize.height - layoutMeasurement.height - contentOffset.y;
              // 실패한 쪽은 아래 [다시 시도]로만 다시 부른다.
              if (
                left < LOAD_MORE_DISTANCE &&
                !activeQuery.isFetchNextPageError
              )
                loadMore();
            }}
            scrollEventThrottle={100}
            testID="activity-scroll"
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
            {activeQuery.isPending && !isQueryOffline(activeQuery) ? (
              <ListSkeleton rows={4} thumbnail={activeTab === "posts"} card />
            ) : isQueryOffline(activeQuery) || isQueryFailed(activeQuery) ? (
              <ErrorState
                message="활동 내역을 불러오지 못했어요. 다시 시도해주세요."
                error={activeQuery.error}
                onRetry={() => void activeQuery.refetch()}
              />
            ) : activeTab === "posts" ? (
              posts.length === 0 ? (
                <Empty
                  icon="inbox"
                  title="작성한 나눔 글이 없어요"
                  description="나눔 탭에서 물품을 등록해보세요."
                  actionLabel="나눔 보러 가기"
                  onAction={() => router.push("/market")}
                  testID="activity-posts-empty"
                />
              ) : (
                <FadeInList style={styles.cardSection}>
                  {/* 나눔 탭 목록과 같은 카드 묶음 */}
                  <ShareList testID="activity-post-list">
                    {posts.map((post) => (
                      <PostRow
                        key={post.id}
                        post={post}
                        categoryName={
                          post.categoryCode
                            ? marketCategories.data?.find(
                                (category) =>
                                  category.code === post.categoryCode,
                              )?.name
                            : undefined
                        }
                        onPress={() => openPost(post.id)}
                      />
                    ))}
                  </ShareList>
                </FadeInList>
              )
            ) : activeTab === "comments" ? (
              comments.length === 0 ? (
                <Empty
                  icon="description"
                  title="작성한 댓글이 없어요"
                  description="나눔 글에 따뜻한 댓글을 남겨보세요."
                  actionLabel="나눔 보러 가기"
                  onAction={() => router.push("/market")}
                  testID="activity-comments-empty"
                />
              ) : (
                <FadeInList style={styles.cardSection}>
                  <ShareList testID="activity-comment-list">
                    {comments.map((comment) => (
                      <CommentRow
                        key={comment.id}
                        comment={comment}
                        onPress={
                          comment.shareId
                            ? () => openPost(comment.shareId as string)
                            : undefined
                        }
                      />
                    ))}
                  </ShareList>
                </FadeInList>
              )
            ) : groups.length === 0 ? (
              <Empty
                icon="groups"
                title="참여 중인 소모임·봉사가 없어요"
                description="관심 있는 모임에 참여해보세요."
                actionLabel="소모임 보러 가기"
                onAction={() => router.push("/group")}
                testID="activity-groups-empty"
              />
            ) : (
              <FadeInList style={styles.cardSection}>
                <ShareList testID="activity-group-list">
                  {groups.map((group) => (
                    <GroupRow
                      key={group.id}
                      group={group}
                      categoryName={
                        group.isVolunteer
                          ? "봉사"
                          : group.categoryCode
                            ? groupCategoryName(
                                group.categoryCode,
                                groupCategories.data,
                              )
                            : undefined
                      }
                      onPress={() => openGroup(group.id)}
                    />
                  ))}
                </ShareList>
              </FadeInList>
            )}
            {activeQuery.data &&
            activeQuery.data.items.length > 0 &&
            (activeQuery.hasNextPage ||
              activeQuery.data.items.length >= END_TEXT_MIN_ITEMS) ? (
              <LoadMoreFooter
                state={
                  activeQuery.isFetchingNextPage
                    ? "loading"
                    : activeQuery.isFetchNextPageError
                      ? "error"
                      : activeQuery.hasNextPage
                        ? "idle"
                        : "end"
                }
                endText="마지막 활동이에요"
                onRetry={loadMore}
                testID="activity-load-more"
              />
            ) : null}
          </PageScrollView>
        </BlurTargetView>
        {/* 탭 줄은 상단바와 함께 유리 안에 고정하고, 목록이 그 아래로 지나간다. */}
        <GlassTopBar
          title="활동 내역"
          back
          onBack={() => router.back()}
          blurTarget={blurTarget}
          onLayout={glass.onBarLayout}
          testID="activity-top-bar"
        >
          <UnderlineTabs
            items={tabItems}
            active={activeTab}
            variant="border"
            onChange={(tab) => setActiveTab(tab as ActivityTab)}
            testIDPrefix="activity-tabs"
          />
        </GlassTopBar>
      </View>
    </Screen>
  );
}

function PostRow({
  post,
  categoryName,
  onPress,
}: {
  post: MyPageActivityPost;
  /** 나눔 탭 카드와 같은 카테고리 배지. 목록에 없는 코드면 숨긴다. */
  categoryName?: string;
  onPress: () => void;
}) {
  // 나눔 탭 목록과 같은 줄: 상태(예약중·나눔완료)는 사진 위에 보인다.
  return (
    <ShareCard
      title={post.title}
      state={post.state}
      category={categoryName}
      meta={post.date}
      photo={post.thumbnailUri}
      thumbSeed={post.thumb}
      onPress={onPress}
      testID={`activity-post-${post.id}`}
    />
  );
}

/** 댓글·소모임 탭의 한 줄. 나눔 글 탭과 같은 ShareList 흰 카드 안에 그린다. */
function TextRow({
  onPress,
  accessibilityLabel,
  testID,
  children,
}: {
  /** 없으면 이동할 곳이 없어 누를 수 없는 줄이다. */
  onPress?: () => void;
  accessibilityLabel?: string;
  testID: string;
  children: ReactNode;
}) {
  if (!onPress) {
    return (
      <View style={styles.textRow} testID={testID}>
        {children}
      </View>
    );
  }
  return (
    <MotionPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={styles.textRow}
      testID={testID}
    >
      {children}
    </MotionPressable>
  );
}

function CommentRow({
  comment,
  onPress,
}: {
  comment: MyPageActivityComment;
  /** 원글 id 가 없으면 이동할 곳이 없어 누를 수 없는 줄이다. */
  onPress?: () => void;
}) {
  // 내가 쓴 댓글을 굵게, 원글 제목은 아래에 "○○ 글에 남김" 으로. 둘이 헷갈리지 않게 한다.
  return (
    <TextRow
      accessibilityLabel={`${comment.content}, ${comment.src} 글에 남김, ${comment.date}`}
      onPress={onPress}
      testID={`activity-comment-${comment.id}`}
    >
      <AppText variant="body" weight="semibold" numberOfLines={2}>
        {comment.content}
      </AppText>
      {/* 제목이 길면 제목만 줄이고 "글에 남김" 은 늘 보인다. */}
      <View style={styles.sourceRow}>
        <AppText
          variant="caption"
          tone="muted"
          weight="regular"
          numberOfLines={1}
          style={styles.sourceTitle}
          testID={`activity-comment-${comment.id}-source`}
        >
          {comment.src}
        </AppText>
        <AppText variant="caption" tone="muted" weight="regular">
          글에 남김
        </AppText>
      </View>
      <AppText variant="caption" tone="muted" weight="regular">
        {comment.date}
      </AppText>
    </TextRow>
  );
}

function GroupRow({
  group,
  categoryName,
  onPress,
}: {
  group: MyPageActivityGroup;
  categoryName?: string;
  onPress: () => void;
}) {
  // 이미 참여한 모임이라 모집 정보(자리·모집중/완료)는 두지 않는다. 개설 승인대기·반려만 알린다.
  const approval =
    group.status && !isApprovedGroupStatus(group.status) ? group.status : null;
  return (
    <TextRow onPress={onPress} testID={`activity-group-${group.id}`}>
      {categoryName || approval ? (
        <View style={styles.groupTop}>
          {categoryName ? (
            <AppText variant="caption" weight="semibold" tone="brand">
              {categoryName}
            </AppText>
          ) : null}
          {approval ? (
            <Badge tone={groupStatusTone(approval)}>
              {groupStatusLabel(approval)}
            </Badge>
          ) : null}
        </View>
      ) : null}
      <AppText variant="body" weight="semibold" numberOfLines={2}>
        {group.name}
      </AppText>
      <AppText variant="caption" tone="muted" weight="regular">
        {`${group.members}명 참여 · ${group.joined} 가입`}
      </AppText>
    </TextRow>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  cardSection: {
    marginHorizontal: theme.layout.screenX,
  },
  body: {
    flexGrow: 1,
    paddingBottom: theme.spacing["4"],
  },
  // 나눔 글 탭 묶음 카드의 줄과 같은 안쪽 여백
  textRow: {
    gap: 2,
    paddingHorizontal: theme.spacing[4],
    paddingVertical: SHARE_ROW_PADDING_Y,
  },
  sourceRow: {
    flexDirection: "row",
    gap: theme.spacing["1"],
  },
  sourceTitle: {
    flexShrink: 1,
  },
  groupTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing["2"],
  },
});
