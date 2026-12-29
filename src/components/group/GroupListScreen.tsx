import {
  useLocalSearchParams,
  useNavigation,
  useRouter,
  type NativeStackNavigationProp,
} from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { StickyHeaderScreen } from "../layout/StickyHeaderScreen";
import {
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
} from "../ui";
import { theme } from "../../constants/theme";
import {
  useAndroidBottomInset,
  withBottomInset,
} from "../../hooks/useAndroidBottomInset";
import { GroupSummaryCard } from "./GroupSummaryCard";
import {
  FALLBACK_GROUP_CATEGORIES,
  groupCategoryName,
  groupStatusLabel,
  groupStatusTone,
} from "../../services/groupMapper";
import {
  useGroupCategories,
  useGroupFilteredList,
  useGroupOverview,
} from "../../hooks/useGroups";
import { useListSearch } from "../../hooks/useListSearch";
import { useMotionRouteParam } from "../../hooks/useMotionRouteParam";
import { useTabReselect } from "../../hooks/useTabReselect";
import type { GroupListKind } from "../../services/groupService";
import type {
  GroupOverviewItem,
  GroupServiceOverviewItem,
} from "../../types/group";
import { useScaleHeightForFont } from "../../lib/fontScale";
import { isQueryFailed } from "../../lib/queryState";

type GroupSection = "all" | "mine";

/** 소모임 탭과 봉사 탭이 같은 화면을 쓴다. 다른 것은 문구·개설 창·카테고리(소모임만)다. */
const copy = {
  group: {
    prefix: "group",
    title: "소모임",
    subtitle: "함께 모여 삶을 나눠요",
    mine: "내 소모임",
    icon: "groups",
    newHref: "/modal/group-new",
    loadError: "소모임을 불러오지 못했어요. 다시 시도해주세요.",
    end: "마지막 소모임이에요",
    searchHint: "다른 검색어나 카테고리로 다시 찾아보세요.",
    emptyTitle: "등록된 소모임이 없어요",
    emptyText: "소모임을 개설하거나 관심 있는 모임에 참여해보세요.",
    emptyMineTitle: "참여 중인 소모임이 없어요",
    emptyMineText: "관심 있는 소모임에 참여해보세요",
  },
  service: {
    prefix: "volunteer",
    title: "봉사",
    subtitle: "필요한 곳에 손을 보태요",
    mine: "내 봉사",
    icon: "volunteer",
    newHref: "/modal/volunteer-new",
    loadError: "봉사를 불러오지 못했어요. 다시 시도해주세요.",
    end: "마지막 봉사예요",
    searchHint: "다른 검색어로 다시 찾아보세요.",
    emptyTitle: "등록된 봉사활동이 없어요",
    emptyText: "새로운 봉사활동이 등록되면 안내해드릴게요.",
    emptyMineTitle: "신청한 봉사가 없어요",
    emptyMineText: "관심 있는 봉사를 신청해보세요",
  },
} as const;

const GROUP_SEGMENT_STICKY_HEIGHT = 60;
const GROUP_STICKY_CONTROLS_HEIGHT = 116;

type GroupStackParamList = {
  "[id]": { id: string };
};

export function GroupListScreen({ kind }: { kind: GroupListKind }) {
  const isService = kind === "service";
  const text = copy[kind];
  const androidBottomInset = useAndroidBottomInset();
  // 글자 크기 설정이 크면 상단 고정 영역 높이도 함께 키운다 (Issue 258)
  const scaleForFont = useScaleHeightForFont();
  const router = useRouter();
  const navigation =
    useNavigation<NativeStackNavigationProp<GroupStackParamList>>();
  const params = useLocalSearchParams<{
    category?: string;
    section?: string;
  }>();
  const overview = useGroupOverview();
  const detailNavigationSuspended = useRef(false);
  const detailNavigationWasBlurred = useRef(false);
  const detailNavigationResetDone = useRef(false);
  const [scrollStateResetKey, setScrollStateResetKey] = useState(0);

  const resetGroupListAfterDetailNavigation = useCallback(() => {
    if (detailNavigationResetDone.current) return;

    detailNavigationResetDone.current = true;
    // 키가 바뀌면 목록이 맨 위로 돌아가고 숨은 컨트롤도 다시 보인다.
    setScrollStateResetKey((key) => key + 1);
  }, []);

  const routeSection: GroupSection = params.section === "mine" ? "mine" : "all";
  const categoriesQuery = useGroupCategories();
  const categoryOptions = categoriesQuery.data?.length
    ? categoriesQuery.data
    : FALLBACK_GROUP_CATEGORIES;
  // 필터 칩: 전체 + 서버가 주는 사용 중인 카테고리(노출 순서)
  const categoryChips = [
    { key: "all", label: "전체" },
    ...categoryOptions.map((option) => ({
      key: option.code,
      label: option.name,
    })),
  ];
  // 서버 목록에 없는 카테고리(예전 키·비활성 코드)로 들어오면 전체로 돌린다.
  // 서버 목록을 받기 전에는 판단하지 않고 그대로 둔다.
  const routeCategory =
    !params.category ||
    (categoriesQuery.isSuccess &&
      !categoryChips.some((chip) => chip.key === params.category))
      ? "all"
      : params.category;
  const [section, setSection] = useMotionRouteParam<GroupSection>(
    routeSection,
    (nextSection) => {
      router.setParams({
        section: nextSection === "all" ? undefined : nextSection,
      });
    },
  );
  const [category, setCategory] = useMotionRouteParam(
    routeCategory,
    (nextCategory) => {
      router.setParams({
        category: nextCategory === "all" ? undefined : nextCategory,
      });
    },
  );
  const search = useListSearch();
  // 보고 있는 탭을 다시 누르면 검색을 닫고 세그먼트·카테고리를 기본값(전체)으로 되돌린다
  useTabReselect(() => {
    search.close();
    setSection("all");
    setCategory("all");
  });
  // 봉사는 카테고리를 고르지 않는다
  const hasCategoryFilter = !isService && section === "all";
  // 카테고리·검색어를 고르면 서버가 거른 목록을, 아니면 기본 목록을 보인다
  const categoryFilter =
    hasCategoryFilter && category !== "all" ? category : undefined;
  const isFiltered =
    section !== "mine" && Boolean(categoryFilter || search.keyword);
  const filtered = useGroupFilteredList({
    kind,
    category: categoryFilter,
    keyword: search.keyword,
    enabled: isFiltered,
  });
  const list = isFiltered ? filtered : overview;
  // 보던 목록이 있으면 새로고침·다음 쪽 받기가 실패해도 그대로 둔다(실패는 목록 끝에서 알린다).
  // 다음 쪽을 이어 받다가 실패했을 때만 "없어요" 대신 오류로 보인다.
  const listItems = (isService ? list.data?.services : list.data?.groups) ?? [];
  const isError =
    isQueryFailed(list) ||
    (isFiltered && list.isFetchNextPageError && listItems.length === 0);
  // 승인 전 모임은 화면에서 빼므로 받은 쪽이 비어도 다음 쪽에 있을 수 있다. "없어요" 전에 이어 받는다.
  const needsMore =
    isFiltered &&
    !isError &&
    !list.isPending &&
    listItems.length === 0 &&
    list.hasNextPage;
  useEffect(() => {
    if (needsMore && !list.isFetchingNextPage) void list.fetchNextPage();
  }, [needsMore, list]);
  const isLoading = !isError && (list.isPending || needsMore);
  // 봉사 기본 목록은 한 번에 다 받는다. 이어 받는 것은 소모임과 거른 목록이다
  const isPaged = section === "all" && (!isService || isFiltered);

  useEffect(() => {
    const unsubscribeBlur = navigation.addListener("blur", () => {
      if (detailNavigationSuspended.current) {
        detailNavigationWasBlurred.current = true;
        if (Platform.OS === "web") {
          resetGroupListAfterDetailNavigation();
        }
      }
    });
    const unsubscribeTransitionEnd = navigation.addListener(
      "transitionEnd",
      (event) => {
        if (
          Platform.OS !== "web" &&
          event.data.closing &&
          detailNavigationSuspended.current
        ) {
          resetGroupListAfterDetailNavigation();
        }
      },
    );
    const unsubscribeFocus = navigation.addListener("focus", () => {
      if (
        detailNavigationSuspended.current &&
        detailNavigationWasBlurred.current
      ) {
        detailNavigationSuspended.current = false;
        detailNavigationWasBlurred.current = false;
        detailNavigationResetDone.current = false;
      }
    });

    return () => {
      unsubscribeBlur();
      unsubscribeTransitionEnd();
      unsubscribeFocus();
    };
  }, [navigation, resetGroupListAfterDetailNavigation]);

  const openGroupDetail = useCallback(
    (id: string) => {
      if (detailNavigationSuspended.current) return;

      detailNavigationSuspended.current = true;
      detailNavigationWasBlurred.current = false;
      detailNavigationResetDone.current = false;
      navigation.dispatch({
        type: "PUSH",
        payload: { name: "[id]", params: { id } },
      });
    },
    [navigation],
  );

  // 보이는 카드만 그리도록 목록(FlatList)에 넘길 줄.
  const items: readonly CompanionItem[] =
    section === "mine"
      ? ((isService ? overview.data?.myServices : overview.data?.myGroups) ??
        [])
      : listItems;
  const rows = isLoading || isError ? [] : items;

  return (
    <StickyHeaderScreen
      testID={`screen-${text.prefix}`}
      title={text.title}
      subtitle={text.subtitle}
      scrollStateResetKey={scrollStateResetKey}
      right={
        <SearchToggleButton
          accessibilityLabel={search.open ? "검색 닫기" : `${text.title} 검색`}
          open={search.open}
          onPress={() => {
            if (search.open) {
              search.close();
              return;
            }
            // 서버 검색은 공개 목록에서만 된다
            setSection("all");
            search.show();
          }}
          testID={`${text.prefix}-search-toggle`}
        />
      }
      refreshing={list.isRefetching}
      onRefresh={() => void list.refresh()}
      onEndReached={() => {
        if (
          isPaged &&
          list.hasNextPage &&
          !list.isFetchingNextPage &&
          !list.isFetchNextPageError
        ) {
          void list.fetchNextPage();
        }
      }}
      list={{
        data: rows,
        keyExtractor: (item) => item.id,
        renderItem: (item, index) => (
          <View style={[styles.cardRow, index > 0 ? styles.cardRowGap : null]}>
            <CompanionCard
              isService={isService}
              item={item}
              categoryName={
                !isService && "category" in item
                  ? groupCategoryName(item.category, categoryOptions)
                  : undefined
              }
              onPress={() =>
                openGroupDetail(
                  "linkedGroupId" in item ? item.linkedGroupId : item.id,
                )
              }
            />
          </View>
        ),
        footer:
          rows.length > 0 ? (
            <View
              style={withBottomInset(styles.listFooter, androidBottomInset)}
            >
              {isPaged ? (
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
                  endText={text.end}
                  onRetry={() => void list.fetchNextPage()}
                  testID={`${text.prefix}-load-more`}
                />
              ) : null}
            </View>
          ) : null,
      }}
      stickyControls={
        <View testID={`${text.prefix}-sticky-controls-content`}>
          {search.open ? (
            <ListSearchBar
              placeholder={`${text.title} 이름이나 내용으로 찾기`}
              value={search.text}
              onChangeText={search.setText}
              testID={`${text.prefix}-search-input`}
            />
          ) : (
            <SegmentedTabs
              items={[
                { key: "all", label: "전체" },
                { key: "mine", label: text.mine },
              ]}
              active={section}
              onChange={setSection}
              style={[styles.segmented, { height: scaleForFont(40) }]}
              testIDPrefix={`${text.prefix}-section`}
            />
          )}
          {hasCategoryFilter ? (
            <FilterChips
              items={categoryChips}
              active={category}
              onChange={setCategory}
              style={[styles.categoryScroll, { height: scaleForFont(44) }]}
              testIDPrefix="group-category"
            />
          ) : null}
        </View>
      }
      stickyControlsHeight={scaleForFont(
        hasCategoryFilter
          ? GROUP_STICKY_CONTROLS_HEIGHT
          : GROUP_SEGMENT_STICKY_HEIGHT,
      )}
      // 내려서 숨은 상태에서 검색을 열어도 검색칸이 바로 보이게 한다.
      stickyControlsRevealKey={search.open ? "search" : "list"}
      stickyControlsHideMode="direction"
      overlay={
        <FloatingActionButton
          label={`${text.title} 개설`}
          icon="add"
          onPress={() => router.push(text.newHref)}
        />
      }
    >
      {rows.length > 0 ? null : (
        <View
          style={withBottomInset(
            [styles.list, isLoading ? null : styles.listEmpty],
            androidBottomInset,
          )}
          testID={`${text.prefix}-scroll-content`}
        >
          {isLoading ? (
            <View style={styles.loading}>
              <ListSkeleton rows={4} thumbnail={false} />
            </View>
          ) : isError ? (
            <ErrorState
              message={text.loadError}
              error={list.error}
              onRetry={() => list.refetch()}
            />
          ) : isFiltered && search.keyword ? (
            <Empty
              icon="search"
              title="검색 결과가 없어요"
              description={text.searchHint}
            />
          ) : (
            <Empty
              icon={text.icon}
              title={section === "mine" ? text.emptyMineTitle : text.emptyTitle}
              description={
                section === "mine" ? text.emptyMineText : text.emptyText
              }
            />
          )}
        </View>
      )}
    </StickyHeaderScreen>
  );
}

/** 전체 봉사만 상태를 글자(`statusLabel`)로 받고, 나머지는 `status` 로 받는다. */
type CompanionItem = GroupOverviewItem | GroupServiceOverviewItem;

/** 일정·장소 한 줄. 둘 다 없으면 빈 글자(줄을 그리지 않는다). */
function scheduleLocationLabel(schedule: string, location: string) {
  return [schedule.trim(), location.trim()].filter(Boolean).join(" · ");
}

/** 목록 카드. 모양은 `GroupSummaryCard`(마이페이지 활동 내역과 같은 카드). */
function CompanionCard({
  isService,
  item,
  categoryName,
  onPress,
}: {
  isService: boolean;
  item: CompanionItem;
  /** 서버 카테고리 목록에서 찾은 이름(소모임만) */
  categoryName?: string;
  onPress: () => void;
}) {
  const status = "status" in item ? item.status : null;
  const statusLabel =
    "status" in item ? groupStatusLabel(item.status) : item.statusLabel;
  const statusTone = status
    ? groupStatusTone(status)
    : statusLabel === "모집중"
      ? "success"
      : "neutral";

  return (
    <GroupSummaryCard
      testID={
        isService ? `group-service-card-${item.id}` : `group-card-${item.id}`
      }
      name={item.name}
      statusLabel={statusLabel}
      statusTone={statusTone}
      categoryName={categoryName}
      info={scheduleLocationLabel(item.schedule, item.location)}
      // 봉사는 개설자(담당자)를 빼고 신청한 사람 / 필요한 인원으로 보인다. 남은 자리는 같다.
      currentMembers={
        isService ? Math.max(item.currentMembers - 1, 0) : item.currentMembers
      }
      maxMembers={
        isService ? Math.max(item.maxMembers - 1, 0) : item.maxMembers
      }
      memberPrefix={isService ? "신청 " : ""}
      showSeats={statusLabel === "모집중"}
      dimmed={status === "closed" || status === "rejected"}
      onPress={onPress}
    />
  );
}

const styles = StyleSheet.create({
  segmented: {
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
  cardRow: {
    marginHorizontal: theme.layout.screenX,
  },
  cardRowGap: {
    marginTop: theme.spacing[3],
  },
  // 맨 아래까지 내렸을 때 끝 문구가 떠 있는 버튼에 가리지 않게 비운다(styles.list 와 같은 값).
  listFooter: {
    paddingBottom: FAB_BOTTOM + theme.size.fabHeight + theme.spacing[6],
  },
});
