import { BlurTargetView } from "expo-blur";
import { AppIcon } from "@/components/ui/app-icon";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState, useRef } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import { Screen } from "../../src/components/layout/Screen";
import {
  AppText,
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
import { GroupSummaryCard } from "../../src/components/group/GroupSummaryCard";
import { useGroupCategories } from "../../src/hooks/useGroups";
import { useMarketCategories } from "../../src/hooks/useMarket";
import {
  groupCategoryName,
  groupStatusLabel,
  groupStatusTone,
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

type ActivityTab = "posts" | "comments" | "groups";

const tabs: readonly { key: ActivityTab; label: string }[] = [
  { key: "posts", label: "나눔 글" },
  { key: "comments", label: "댓글" },
  { key: "groups", label: "소모임" },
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
              <ListSkeleton rows={4} />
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
                  {/* 나눔 글 탭과 같은 흰 묶음 카드, 줄 사이는 얇은 선 */}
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
                title="참여 중인 소모임이 없어요"
                description="관심 있는 소모임에 참여해보세요."
                actionLabel="소모임 보러 가기"
                onAction={() => router.push("/group")}
                testID="activity-groups-empty"
              />
            ) : (
              <FadeInList style={[styles.cardSection, styles.groupList]}>
                {/* 소모임·봉사 탭 목록과 같은 카드 */}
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
              </FadeInList>
            )}
            {activeQuery.data && activeQuery.data.items.length > 0 ? (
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

/** 줄 오른쪽 › (누르면 이동한다는 표시). 누름은 줄 전체가 받는다. */
function RowChevron() {
  return (
    <View pointerEvents="none" style={styles.chevron}>
      <AppIcon
        name="chevron-right"
        size={20}
        color={theme.colors.borderStrong}
      />
    </View>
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
  // 나눔 탭 목록과 같은 줄: 상태(예약중·나눔완료)는 사진 왼쪽 위 배지, 나눔완료는 흐리게.
  return (
    <ShareCard
      title={post.title}
      state={post.state}
      category={categoryName}
      meta={post.date}
      photo={post.thumbnailUri}
      thumbSeed={post.thumb}
      onPress={onPress}
      style={post.state === "done" ? styles.rowDone : null}
      testID={`activity-post-${post.id}`}
    />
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
  // 어느 글에 단 댓글인지 먼저 보이게 원글 제목을 위에 작게, 그 아래 댓글과 시간.
  // 나눔 글 탭과 같은 ShareList 흰 카드 안의 한 줄이다(줄 사이 구분선은 ShareList 가 그린다).
  const body = (
    <>
      <AppText
        variant="caption"
        tone="muted"
        weight="regular"
        numberOfLines={1}
        testID={`activity-comment-${comment.id}-source`}
      >
        {comment.src}
      </AppText>
      <AppText
        variant="label"
        weight="regular"
        numberOfLines={2}
        style={styles.commentText}
      >
        {comment.content}
      </AppText>
      <AppText
        variant="caption"
        tone="muted"
        weight="regular"
        style={styles.date}
      >
        {comment.date}
      </AppText>
    </>
  );
  const rowStyle = [
    styles.commentRow,
    onPress ? styles.commentRowPressable : null,
  ];

  if (!onPress) {
    return <View style={rowStyle}>{body}</View>;
  }
  return (
    <MotionPressable
      accessibilityRole="button"
      accessibilityLabel={`${comment.src} 글의 댓글 보기`}
      onPress={onPress}
      style={rowStyle}
      testID={`activity-comment-${comment.id}`}
    >
      {body}
      <RowChevron />
    </MotionPressable>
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
  return (
    <GroupSummaryCard
      testID={`activity-group-${group.id}`}
      name={group.name}
      statusLabel={group.status ? groupStatusLabel(group.status) : undefined}
      statusTone={group.status ? groupStatusTone(group.status) : "neutral"}
      categoryName={categoryName}
      info={`${group.joined} 가입`}
      currentMembers={group.members}
      maxMembers={group.maxMembers}
      memberPrefix={group.isVolunteer ? "참여 " : ""}
      showSeats={!group.status || group.status === "open"}
      dimmed={group.status === "closed" || group.status === "rejected"}
      onPress={onPress}
    />
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  chevron: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: theme.spacing[4],
    justifyContent: "center",
  },
  cardSection: {
    marginHorizontal: theme.layout.screenX,
  },
  groupList: {
    gap: theme.spacing[3],
  },
  rowDone: {
    opacity: theme.opacity.soft,
  },
  body: {
    flexGrow: 1,
    paddingBottom: theme.spacing["4"],
  },
  // 나눔 글 탭 묶음 카드의 줄과 같은 안쪽 여백
  commentRow: {
    paddingHorizontal: theme.spacing[4],
    paddingVertical: SHARE_ROW_PADDING_Y,
  },
  commentRowPressable: {
    paddingRight: theme.spacing[4] + 20 + theme.spacing["2"],
  },
  commentText: {
    marginTop: theme.spacing["1"],
  },
  date: {
    marginTop: theme.spacing["1"],
  },
});
