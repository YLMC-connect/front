import {
  useLocalSearchParams,
  useNavigation,
  useRouter,
  type NativeStackNavigationProp,
} from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { StickyHeaderScreen } from "../../../src/components/layout/StickyHeaderScreen";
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
} from "../../../src/components/ui";
import { theme } from "../../../src/constants/theme";
import {
  useAndroidBottomInset,
  withBottomInset,
} from "../../../src/hooks/useAndroidBottomInset";
import { GroupSummaryCard } from "../../../src/components/group/GroupSummaryCard";
import {
  FALLBACK_GROUP_CATEGORIES,
  groupCategoryName,
  groupStatusLabel,
  groupStatusTone,
} from "../../../src/services/groupMapper";
import {
  useGroupCategories,
  useGroupFilteredList,
  useGroupOverview,
} from "../../../src/hooks/useGroups";
import { useListSearch } from "../../../src/hooks/useListSearch";
import { useMotionRouteParam } from "../../../src/hooks/useMotionRouteParam";
import { useTabReselect } from "../../../src/hooks/useTabReselect";
import type {
  GroupOverviewItem,
  GroupServiceOverviewItem,
} from "../../../src/types/group";
import { useScaleHeightForFont } from "../../../src/lib/fontScale";
import { isQueryFailed } from "../../../src/lib/queryState";

type GroupSection = "groups" | "service" | "mine";

const sections: readonly { key: GroupSection; label: string }[] = [
  { key: "groups", label: "소모임" },
  { key: "service", label: "봉사" },
  { key: "mine", label: "내 모임" },
];

const GROUP_SEGMENT_STICKY_HEIGHT = 60;
const GROUP_STICKY_CONTROLS_HEIGHT = 116;

type GroupStackParamList = {
  "[id]": { id: string };
};

export default function GroupScreen() {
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

  const routeSection: GroupSection =
    params.section === "service"
      ? "service"
      : params.section === "mine"
        ? "mine"
        : "groups";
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
        section: nextSection === "groups" ? undefined : nextSection,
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
  // 동행 탭을 다시 누르면 검색을 닫고 세그먼트·카테고리를 기본값(소모임·전체)으로 되돌린다
  useTabReselect(() => {
    search.close();
    setSection("groups");
    setCategory("all");
  });
  // 카테고리·검색어를 고르면 서버가 거른 목록을, 아니면 기본 목록을 보인다
  const categoryFilter =
    section === "groups" && category !== "all" ? category : undefined;
  const isFiltered =
    section !== "mine" && Boolean(categoryFilter || search.keyword);
  const filtered = useGroupFilteredList({
    kind: section === "service" ? "service" : "group",
    category: categoryFilter,
    keyword: search.keyword,
    enabled: isFiltered,
  });
  const list = isFiltered ? filtered : overview;
  // 보던 목록이 있으면 새로고침·다음 쪽 받기가 실패해도 그대로 둔다(실패는 목록 끝에서 알린다).
  const isError = isQueryFailed(list);
  const groups = list.data?.groups ?? [];
  const serviceItems = list.data?.services ?? [];
  const myGroups = overview.data?.myGroups ?? [];
  const isLoading = !isError && list.isPending;
  // 봉사 기본 목록은 한 번에 다 받는다. 이어 받는 것은 소모임과 거른 목록이다
  const isPaged = section === "groups" || isFiltered;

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
  const rows: CompanionRow[] =
    isLoading || isError
      ? []
      : section === "service"
        ? serviceItems.map((item) => ({ kind: "service", item }))
        : (section === "mine" ? myGroups : groups).map((item) => ({
            kind: "group",
            item,
            categoryName: groupCategoryName(item.category, categoryOptions),
          }));

  const hasCategoryFilter = section === "groups";

  return (
    <StickyHeaderScreen
      testID="screen-group"
      title="동행"
      subtitle="소모임과 봉사로 함께 걸어가요"
      scrollStateResetKey={scrollStateResetKey}
      right={
        <SearchToggleButton
          accessibilityLabel={
            search.open
              ? "검색 닫기"
              : section === "service"
                ? "봉사 검색"
                : "소모임 검색"
          }
          open={search.open}
          onPress={() => {
            if (search.open) {
              search.close();
              return;
            }
            // 서버 검색은 공개 목록에서만 된다
            if (section === "mine") setSection("groups");
            search.show();
          }}
          testID="group-search-toggle"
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
        keyExtractor: (row) => `${row.kind}-${row.item.id}`,
        renderItem: (row, index) => (
          <View style={[styles.cardRow, index > 0 ? styles.cardRowGap : null]}>
            {row.kind === "service" ? (
              <CompanionCard
                kind="service"
                item={row.item}
                onPress={() => openGroupDetail(row.item.linkedGroupId)}
              />
            ) : (
              <CompanionCard
                kind="group"
                item={row.item}
                categoryName={row.categoryName}
                onPress={() => openGroupDetail(row.item.id)}
              />
            )}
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
                  endText={
                    section === "service"
                      ? "마지막 봉사예요"
                      : "마지막 소모임이에요"
                  }
                  onRetry={() => void list.fetchNextPage()}
                  testID="group-load-more"
                />
              ) : null}
            </View>
          ) : null,
      }}
      stickyControls={
        <View testID="group-sticky-controls-content">
          {search.open ? (
            <ListSearchBar
              placeholder={
                section === "service"
                  ? "봉사 이름이나 내용으로 찾기"
                  : "소모임 이름이나 내용으로 찾기"
              }
              value={search.text}
              onChangeText={search.setText}
              testID="group-search-input"
            />
          ) : (
            <SegmentedTabs
              items={sections}
              active={section}
              onChange={setSection}
              style={[styles.segmented, { height: scaleForFont(40) }]}
              testIDPrefix="group-section"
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
      stickyControlsHideMode="direction"
      overlay={
        <FloatingActionButton
          label={section === "service" ? "봉사 개설" : "소모임 개설"}
          icon="add"
          onPress={() =>
            router.push(
              section === "service"
                ? "/modal/volunteer-new"
                : "/modal/group-new",
            )
          }
        />
      }
    >
      {rows.length > 0 ? null : (
        <View
          style={withBottomInset(
            [styles.list, isLoading ? null : styles.listEmpty],
            androidBottomInset,
          )}
          testID="group-scroll-content"
        >
          {isLoading ? (
            <View style={styles.loading}>
              <ListSkeleton rows={4} thumbnail={false} />
            </View>
          ) : isError ? (
            <ErrorState
              message={
                section === "service"
                  ? "봉사를 불러오지 못했어요. 다시 시도해주세요."
                  : "소모임을 불러오지 못했어요. 다시 시도해주세요."
              }
              error={list.error}
              onRetry={() => list.refetch()}
            />
          ) : isFiltered && search.keyword ? (
            <Empty
              icon="search"
              title="검색 결과가 없어요"
              description={
                section === "service"
                  ? "다른 검색어로 다시 찾아보세요."
                  : "다른 검색어나 카테고리로 다시 찾아보세요."
              }
            />
          ) : section === "service" ? (
            <Empty
              icon="groups"
              title="등록된 봉사활동이 없어요"
              description="새로운 봉사활동이 등록되면 안내해드릴게요."
            />
          ) : section === "mine" ? (
            <Empty
              icon="groups"
              title="참여 중인 소모임이 없어요"
              description="관심 있는 소모임에 참여해보세요"
            />
          ) : (
            <Empty
              icon="groups"
              title="등록된 소모임이 없어요"
              description="소모임을 개설하거나 관심 있는 모임에 참여해보세요."
            />
          )}
        </View>
      )}
    </StickyHeaderScreen>
  );
}

type CompanionRow =
  | { kind: "group"; item: GroupOverviewItem; categoryName: string }
  | { kind: "service"; item: GroupServiceOverviewItem };

/** 일정·장소 한 줄. 둘 다 없으면 빈 글자(줄을 그리지 않는다). */
function scheduleLocationLabel(schedule: string, location: string) {
  return [schedule.trim(), location.trim()].filter(Boolean).join(" · ");
}

/** 동행 탭 카드. 모양은 `GroupSummaryCard`(마이페이지 활동 내역과 같은 카드). */
function CompanionCard(
  props:
    | {
        kind: "group";
        item: GroupOverviewItem;
        /** 서버 카테고리 목록에서 찾은 이름 */
        categoryName: string;
        onPress: () => void;
      }
    | {
        kind: "service";
        item: GroupServiceOverviewItem;
        onPress: () => void;
      },
) {
  const isService = props.kind === "service";
  const groupStatus = props.kind === "group" ? props.item.status : null;
  const statusLabel = groupStatus
    ? groupStatusLabel(groupStatus)
    : props.kind === "service"
      ? props.item.statusLabel
      : "";
  const statusTone = groupStatus
    ? groupStatusTone(groupStatus)
    : props.kind === "service" && props.item.statusLabel === "모집중"
      ? "success"
      : "neutral";

  return (
    <GroupSummaryCard
      testID={
        isService
          ? `group-service-card-${props.item.id}`
          : `group-card-${props.item.id}`
      }
      name={props.item.name}
      statusLabel={statusLabel}
      statusTone={statusTone}
      categoryName={props.kind === "group" ? props.categoryName : undefined}
      info={scheduleLocationLabel(props.item.schedule, props.item.location)}
      // 봉사는 개설자(담당자)를 빼고 신청한 사람 / 필요한 인원으로 보인다. 남은 자리는 같다.
      currentMembers={
        isService
          ? Math.max(props.item.currentMembers - 1, 0)
          : props.item.currentMembers
      }
      maxMembers={
        isService
          ? Math.max(props.item.maxMembers - 1, 0)
          : props.item.maxMembers
      }
      memberPrefix={isService ? "신청 " : ""}
      showSeats={statusLabel === "모집중"}
      dimmed={groupStatus === "closed" || groupStatus === "rejected"}
      onPress={props.onPress}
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
