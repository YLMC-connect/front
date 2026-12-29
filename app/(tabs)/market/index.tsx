import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { StickyHeaderScreen } from "../../../src/components/layout/StickyHeaderScreen";
import {
  AppText,
  Empty,
  ErrorState,
  FAB_BOTTOM,
  FilterChips,
  FloatingActionButton,
  ListSearchBar,
  ListSkeleton,
  LoadMoreFooter,
  SearchToggleButton,
  SegmentedTabs,
} from "../../../src/components/ui";
import {
  ShareCard,
  type ShareCardState,
} from "../../../src/components/ui/share-card";
import { theme } from "../../../src/constants/theme";
import {
  useAndroidBottomInset,
  withBottomInset,
} from "../../../src/hooks/useAndroidBottomInset";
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
import { useListSearch } from "../../../src/hooks/useListSearch";
import { useMotionRouteParam } from "../../../src/hooks/useMotionRouteParam";
import { useTabReselect } from "../../../src/hooks/useTabReselect";
import { useScaleHeightForFont } from "../../../src/lib/fontScale";
import { formatRelativeTime } from "../../../src/lib/relativeTime";
import { isQueryFailed } from "../../../src/lib/queryState";

/** 세그먼트는 누가 올렸는지 하나로만 나눈다. 끝난 나눔은 '전체' 목록 맨 아래에 모인다. */
type MarketSegment = "all" | "mine";

const statusTabs: readonly { key: MarketSegment; label: string }[] = [
  { key: "all", label: "전체" },
  { key: "mine", label: "내 나눔" },
];

const MARKET_STICKY_CONTROLS_HEIGHT = 116;

export default function MarketScreen() {
  const androidBottomInset = useAndroidBottomInset();
  // 글자 크기 설정이 크면 상단 고정 영역 높이도 함께 키운다 (Issue 258)
  const scaleForFont = useScaleHeightForFont();
  const router = useRouter();
  const params = useLocalSearchParams<{
    category?: string;
    status?: string;
  }>();
  // 예전 딥링크의 status=sharing 은 '전체'로 본다.
  const routeStatus: MarketSegment = params.status === "mine" ? "mine" : "all";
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
      router.setParams({ status: status === "all" ? undefined : status });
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
  const search = useListSearch();
  // 나눔 탭을 다시 누르면 검색을 닫고 세그먼트·카테고리를 기본값(전체·전체)으로 되돌린다
  useTabReselect(() => {
    search.close();
    setActiveStatus("all");
    setCategory("all");
  });
  const overview = useMarketOverview(categoryFilter, search.keyword);
  const mine = useMyMarketOverview(categoryFilter, activeStatus === "mine");
  const list = activeStatus === "mine" ? mine : overview;
  const sourceItems = list.data?.items ?? [];
  const visiblePosts =
    activeStatus === "mine"
      ? sourceItems
      : sourceItems.filter(
          (post) => category === "all" || post.category === category,
        );
  // 보던 목록이 있으면 새로고침·다음 쪽 받기가 실패해도 그대로 둔다(실패는 목록 끝에서 알린다).
  // 맞는 글을 찾던 중에 실패했을 때만 "없어요" 대신 오류로 보인다.
  const isError =
    isQueryFailed(list) ||
    (list.isFetchNextPageError && visiblePosts.length === 0);
  // 카테고리는 화면에서 거른다. 받은 페이지에 맞는 글이 없으면 다음 페이지를 이어 받아
  // 빈 화면을 잘못 띄우지 않는다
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
  const showList = !isLoading && !isError && visiblePosts.length > 0;
  // 보이는 줄만 그리는 목록에 넘길 줄. 진행 중 묶음 → '끝난 나눔' 제목 → 끝난 묶음 순서.
  const rows: MarketRow[] = showList
    ? [
        ...toPostRows(activePosts, "active"),
        ...(donePosts.length > 0 ? [{ kind: "doneHeading" as const }] : []),
        ...toPostRows(donePosts, "done"),
      ]
    : [];
  const renderPost = (post: MarketOverviewItem) => (
    <ShareCard
      title={post.title}
      state={shareStateOf(post.status)}
      category={categoryNameOf(categories.data, post.category)}
      meta={`${post.authorName} · ${formatRelativeTime(post.createdAt)}`}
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
      subtitle="필요한 물건을 나누고 받아요"
      right={
        <SearchToggleButton
          accessibilityLabel={search.open ? "검색 닫기" : "나눔 검색"}
          open={search.open}
          onPress={() => {
            if (search.open) {
              search.close();
              return;
            }
            // 서버 검색은 전체 나눔에서만 된다
            setActiveStatus("all");
            search.show();
          }}
          testID="market-search-toggle"
        />
      }
      refreshing={list.isRefetching}
      onRefresh={() => void list.refresh()}
      list={{
        data: rows,
        keyExtractor: (row) =>
          row.kind === "post" ? `${row.group}-${row.post.id}` : "done-heading",
        renderItem: (row) =>
          row.kind === "doneHeading" ? (
            <AppText
              variant="label"
              weight="semibold"
              tone="muted"
              style={styles.doneHeading}
              testID="market-done-heading"
            >
              끝난 나눔
            </AppText>
          ) : (
            // ShareList 묶음 모양(흰 바탕·둥근 모서리·줄 사이 구분선)을 줄마다 나눠 그린다.
            <View
              style={[
                styles.row,
                row.first && styles.rowFirst,
                row.last && styles.rowLast,
              ]}
              testID={`market-row-${row.group}-${row.post.id}`}
            >
              {row.first ? null : <View style={styles.rowDivider} />}
              {renderPost(row.post)}
            </View>
          ),
        footer: showList ? (
          <View style={withBottomInset(styles.listFooter, androidBottomInset)}>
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
          </View>
        ) : null,
      }}
      onEndReached={() => {
        // 실패한 쪽은 목록 끝 [다시 시도]로만 다시 부른다.
        if (
          list.hasNextPage &&
          !list.isFetchingNextPage &&
          !list.isFetchNextPageError
        ) {
          void list.fetchNextPage();
        }
      }}
      stickyControls={
        <View testID="market-sticky-controls-content">
          {search.open ? (
            <ListSearchBar
              placeholder="제목이나 내용으로 찾기"
              value={search.text}
              onChangeText={search.setText}
              testID="market-search-input"
            />
          ) : (
            <SegmentedTabs
              items={statusTabs}
              active={activeStatus}
              onChange={setActiveStatus}
              style={[styles.statusTabs, { height: scaleForFont(40) }]}
              testIDPrefix="market-status"
            />
          )}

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
      // 소모임·봉사와 동일: 내릴 때 숨김 · 위로 살짝 올리면 세그먼트·필터 다시 표시.
      // 내려서 숨은 상태에서 검색을 열어도 검색칸이 바로 보이게 한다.
      stickyControlsRevealKey={search.open ? "search" : "list"}
      stickyControlsHideMode="direction"
      overlay={
        <FloatingActionButton
          label="나눔 등록"
          icon="add"
          onPress={() => router.push("/modal/market-new")}
        />
      }
    >
      {showList ? null : (
        <View
          style={withBottomInset(
            [
              styles.list,
              !isLoading && (isError || visiblePosts.length === 0)
                ? styles.listEmpty
                : null,
            ],
            androidBottomInset,
          )}
        >
          {isLoading ? (
            <View style={styles.loading}>
              <ListSkeleton rows={4} />
            </View>
          ) : isError ? (
            <ErrorState
              message="나눔 글을 불러오지 못했어요. 다시 시도해주세요."
              error={list.error}
              onRetry={() =>
                list.isFetchNextPageError
                  ? list.fetchNextPage()
                  : list.refetch()
              }
            />
          ) : (
            <MarketEmptyState
              status={activeStatus}
              isSearching={Boolean(search.keyword)}
            />
          )}
        </View>
      )}
    </StickyHeaderScreen>
  );
}

type MarketRow =
  | {
      kind: "post";
      post: MarketOverviewItem;
      group: "active" | "done";
      first: boolean;
      last: boolean;
    }
  | { kind: "doneHeading" };

function toPostRows(
  posts: MarketOverviewItem[],
  group: "active" | "done",
): MarketRow[] {
  return posts.map((post, index) => ({
    kind: "post",
    post,
    group,
    first: index === 0,
    last: index === posts.length - 1,
  }));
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
      : {
          title: "아직 나눔 글이 없어요",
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
    marginTop: theme.spacing[1],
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
  row: {
    marginHorizontal: theme.layout.screenX,
    backgroundColor: theme.colors.surface,
    overflow: "hidden",
  },
  rowFirst: {
    borderTopLeftRadius: theme.radius.md,
    borderTopRightRadius: theme.radius.md,
  },
  rowLast: {
    borderBottomLeftRadius: theme.radius.md,
    borderBottomRightRadius: theme.radius.md,
  },
  rowDivider: {
    height: 1,
    backgroundColor: theme.colors.surfaceSubtle,
  },
  // 맨 아래까지 내렸을 때 끝 문구가 떠 있는 버튼에 가리지 않게 비운다(styles.list 와 같은 값).
  listFooter: {
    paddingBottom: FAB_BOTTOM + theme.size.fabHeight + theme.spacing[6],
  },
  doneHeading: {
    marginHorizontal: theme.layout.screenX,
    marginTop: theme.spacing[6],
    marginBottom: theme.spacing[2],
  },
  rowDone: {
    opacity: theme.opacity.soft,
  },
});
