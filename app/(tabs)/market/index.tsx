import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { StickyHeaderScreen } from "../../../src/components/layout/StickyHeaderScreen";
import {
  AppText,
  Empty,
  ErrorState,
  FAB_BOTTOM,
  FadeInList,
  FilterChips,
  FloatingActionButton,
  ListSkeleton,
  LoadMoreFooter,
  SegmentedTabs,
} from "../../../src/components/ui";
import {
  ShareCard,
  ShareList,
  type ShareCardState,
} from "../../../src/components/ui/share-card";
import { theme } from "../../../src/constants/theme";
import {
  useMarketCategories,
  useMarketOverview,
  useMyMarketOverview,
} from "../../../src/hooks/useMarket";
import type {
  MarketCategoryCode,
  MarketCategoryOption,
  MarketOverviewItem,
} from "../../../src/types/market";
import { useMotionRouteParam } from "../../../src/hooks/useMotionRouteParam";
import { useTabReselect } from "../../../src/hooks/useTabReselect";
import { useScaleHeightForFont } from "../../../src/lib/fontScale";

type MarketSegment = "all" | "sharing" | "mine";

const statusTabs: readonly { key: MarketSegment; label: string }[] = [
  { key: "all", label: "전체" },
  { key: "sharing", label: "나눔중" },
  { key: "mine", label: "내 나눔" },
];

const MARKET_STICKY_CONTROLS_HEIGHT = 116;

export default function MarketScreen() {
  // 글자 크기 설정이 크면 상단 고정 영역 높이도 함께 키운다 (Issue 258)
  const scaleForFont = useScaleHeightForFont();
  const router = useRouter();
  const params = useLocalSearchParams<{
    category?: string;
    status?: string;
  }>();
  const routeStatus =
    params.status === "all" ||
    params.status === "sharing" ||
    params.status === "mine"
      ? params.status
      : "sharing";
  const categories = useMarketCategories();
  // 필터 칩은 "전체" + 서버 카테고리 목록(노출 순서)
  const categoryChips = [
    { key: "all", label: "전체" },
    ...(categories.data ?? []).map((item) => ({
      key: item.code,
      label: item.name,
    })),
  ];
  const routeCategory = params.category || "all";
  const [activeStatus, setActiveStatus] = useMotionRouteParam<MarketSegment>(
    routeStatus,
    (status) => {
      router.setParams({ status: status === "sharing" ? undefined : status });
    },
  );
  const [selectedCategory, setCategory] = useMotionRouteParam(
    routeCategory,
    (nextCategory) => {
      router.setParams({
        category: nextCategory === "all" ? undefined : nextCategory,
      });
    },
  );
  // 목록을 받은 뒤 서버에 없는 코드(옛 딥링크 등)면 "전체"로 본다. 활성 칩 없이 걸러지지 않게 한다
  const category =
    selectedCategory !== "all" &&
    categories.data &&
    !categories.data.some((item) => item.code === selectedCategory)
      ? "all"
      : selectedCategory;
  const categoryFilter =
    category === "all" ? undefined : (category as MarketCategoryCode);
  // 나눔 탭을 다시 누르면 세그먼트·카테고리를 기본값(나눔중·전체)으로 되돌린다
  useTabReselect(() => {
    setActiveStatus("sharing");
    setCategory("all");
  });
  const overview = useMarketOverview(categoryFilter);
  const mine = useMyMarketOverview(categoryFilter, activeStatus === "mine");
  const list = activeStatus === "mine" ? mine : overview;
  const isError = list.isError;
  const sourceItems = list.data?.items ?? [];
  const statusPosts = isError
    ? []
    : activeStatus === "sharing"
      ? sourceItems.filter(
          (post) => post.status === "sharing" || post.status === "reserved",
        )
      : sourceItems;
  const visiblePosts =
    activeStatus === "mine"
      ? statusPosts
      : statusPosts.filter(
          (post) => category === "all" || post.category === category,
        );
  // "나눔중"(나눔중+예약중)은 서버 상태값 하나로 거를 수 없어 화면에서 거른다.
  // 받은 페이지에 맞는 글이 없으면 다음 페이지를 이어 받아 빈 화면을 잘못 띄우지 않는다
  const needsMore =
    !isError &&
    !list.isPending &&
    visiblePosts.length === 0 &&
    list.hasNextPage;
  useEffect(() => {
    if (needsMore && !list.isFetchingNextPage) void list.fetchNextPage();
  }, [needsMore, list]);
  const isLoading = (list.isPending || needsMore) && !isError;
  // '전체'에서는 나눔완료 글을 목록 끝 '끝난 나눔' 묶음으로 모아, 아직 받을 수 있는 물건을 먼저 보인다.
  const groupDone = activeStatus === "all";
  const activePosts = groupDone
    ? visiblePosts.filter((post) => post.status !== "done")
    : visiblePosts;
  const donePosts = groupDone
    ? visiblePosts.filter((post) => post.status === "done")
    : [];
  const renderPost = (post: MarketOverviewItem) => (
    <ShareCard
      key={post.id}
      title={post.title}
      state={shareStateOf(post.status)}
      category={categoryNameOf(categories.data, post.category)}
      meta={`${post.authorName} · ${post.createdLabel}`}
      photo={post.thumbnailUrl}
      thumbSeed={post.thumbSeed}
      onPress={() => router.push(`/market/${post.id}`)}
      // 나눔완료는 일부러 덜 보이게 흐린다(디자인 시스템 opacity-soft).
      style={post.status === "done" ? styles.rowDone : null}
      testID={`market-post-${post.id}`}
    />
  );

  return (
    <StickyHeaderScreen
      testID="screen-market"
      title="나눔"
      // 부제는 빼고 머리글을 줄여, 세그먼트·칩 아래 목록을 위로 올린다.
      compact
      refreshing={list.isRefetching}
      onRefresh={() => void list.refetch()}
      onEndReached={() => {
        if (list.hasNextPage && !list.isFetchingNextPage) {
          void list.fetchNextPage();
        }
      }}
      stickyControls={
        <View testID="market-sticky-controls-content">
          <SegmentedTabs
            items={statusTabs}
            active={activeStatus}
            onChange={setActiveStatus}
            style={[styles.statusTabs, { height: scaleForFont(40) }]}
            testIDPrefix="market-status"
          />

          <FilterChips
            items={categoryChips}
            active={category}
            onChange={setCategory}
            style={[styles.categoryScroll, { height: scaleForFont(44) }]}
            testIDPrefix="market-category"
          />
        </View>
      }
      stickyControlsHeight={scaleForFont(MARKET_STICKY_CONTROLS_HEIGHT)}
      // 동행과 동일: 내릴 때 숨김 · 위로 살짝 올리면 세그먼트·필터 다시 표시.
      stickyControlsHideMode="direction"
      overlay={
        <FloatingActionButton
          label="나눔하기"
          icon="add"
          onPress={() => router.push("/modal/market-new")}
        />
      }
    >
      <View
        style={[
          styles.list,
          !isLoading && (isError || visiblePosts.length === 0)
            ? styles.listEmpty
            : null,
        ]}
      >
        {isLoading ? (
          <View style={styles.loading}>
            <ListSkeleton rows={4} />
          </View>
        ) : isError ? (
          <ErrorState
            message="네트워크 연결을 확인하고 다시 시도해주세요."
            onRetry={() => list.refetch()}
          />
        ) : visiblePosts.length === 0 ? (
          <MarketEmptyState status={activeStatus} isSearching={false} />
        ) : (
          <FadeInList>
            <ShareList style={styles.shareList} testID="market-list">
              {activePosts.map(renderPost)}
            </ShareList>
            {donePosts.length > 0 ? (
              <>
                <AppText
                  variant="label"
                  weight="semibold"
                  tone="muted"
                  style={styles.doneHeading}
                  testID="market-done-heading"
                >
                  끝난 나눔
                </AppText>
                <ShareList style={styles.shareList} testID="market-done-list">
                  {donePosts.map(renderPost)}
                </ShareList>
              </>
            ) : null}
          </FadeInList>
        )}
        {!isLoading && !isError && visiblePosts.length > 0 ? (
          <LoadMoreFooter
            state={
              list.isFetchingNextPage
                ? "loading"
                : list.isFetchNextPageError
                  ? "error"
                  : list.hasNextPage
                    ? "idle"
                    : "end"
            }
            onRetry={() => void list.fetchNextPage()}
            testID="market-load-more"
          />
        ) : null}
      </View>
    </StickyHeaderScreen>
  );
}

function shareStateOf(status: MarketOverviewItem["status"]): ShareCardState {
  if (status === "done") return "done";
  if (status === "reserved") return "reserved";
  return "open";
}

/** 서버 목록에 없는 코드(비활성 등)는 이름을 비워 배지를 숨긴다. */
function categoryNameOf(
  categories: readonly MarketCategoryOption[] | undefined,
  code: string,
) {
  return categories?.find((category) => category.code === code)?.name;
}

function MarketEmptyState({
  status,
  isSearching,
}: {
  status: MarketSegment;
  isSearching?: boolean;
}) {
  const message = isSearching
    ? {
        title: "검색 결과가 없어요",
        description: "다른 검색어나 카테고리로 다시 찾아보세요.",
      }
    : status === "mine"
      ? {
          title: "아직 등록한 나눔이 없어요",
          description:
            "내가 올린 물건과 진행 상태를\n이곳에서 확인할 수 있어요.",
        }
      : status === "sharing"
        ? {
            title: "진행 중인 나눔이 없어요",
            description:
              "첫 나눔을 시작해보세요.\n받는 분께 사랑을 전할 수 있어요.",
          }
        : {
            title: "아직 나눔 게시글이 없어요",
            description:
              "첫 나눔을 시작해보세요.\n받는 분께 사랑을 전할 수 있어요.",
          };

  return (
    <Empty
      icon={isSearching ? "search" : "shopping-bag"}
      title={message.title}
      description={message.description}
    />
  );
}

const styles = StyleSheet.create({
  statusTabs: {
    flexShrink: 0,
    height: 40,
    marginHorizontal: theme.layout.screenX,
    marginTop: 4,
    marginBottom: theme.spacing[3],
  },
  categoryScroll: {
    flexGrow: 0,
    flexShrink: 0,
    height: 44,
    marginBottom: theme.spacing[2],
  },
  // 맨 아래까지 내렸을 때 마지막 줄·끝 문구가 떠 있는 버튼에 가리지 않게
  // 버튼 위치(탭바 위) + 버튼 높이 + 여유만큼 아래를 비운다.
  list: {
    flex: 1,
    paddingBottom: FAB_BOTTOM + theme.size.fabHeight + theme.spacing[6],
  },
  listEmpty: {
    paddingBottom: 120,
  },
  loading: {
    paddingTop: theme.spacing[2],
  },
  shareList: {
    marginHorizontal: theme.layout.screenX,
  },
  doneHeading: {
    marginHorizontal: theme.layout.screenX,
    marginTop: theme.spacing[6],
    marginBottom: theme.spacing[2],
  },
  rowDone: {
    opacity: theme.opacity.soft,
  },
  emptyWrap: {
    paddingHorizontal: 32,
    paddingTop: 56,
    paddingBottom: 60,
  },
});
