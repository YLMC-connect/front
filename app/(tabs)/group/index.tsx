import {
  useLocalSearchParams,
  useNavigation,
  useRouter,
  type NativeStackNavigationProp,
} from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, ScrollView, StyleSheet, View } from "react-native";
import { StickyHeaderScreen } from "../../../src/components/layout/StickyHeaderScreen";
import {
  AppText,
  Badge,
  Card,
  Empty,
  ErrorState,
  FAB_BOTTOM,
  FadeInList,
  FilterChips,
  FloatingActionButton,
  ListSkeleton,
  LoadMoreFooter,
  ProgressBar,
  SegmentedTabs,
} from "../../../src/components/ui";
import { theme } from "../../../src/constants/theme";
import {
  FALLBACK_GROUP_CATEGORIES,
  groupCategoryName,
  groupStatusLabel,
  groupStatusTone,
} from "../../../src/services/groupMapper";
import {
  useGroupCategories,
  useGroupOverview,
} from "../../../src/hooks/useGroups";
import { useMotionRouteParam } from "../../../src/hooks/useMotionRouteParam";
import { useTabReselect } from "../../../src/hooks/useTabReselect";
import type {
  GroupOverviewItem,
  GroupServiceOverviewItem,
} from "../../../src/types/group";
import { useScaleHeightForFont } from "../../../src/lib/fontScale";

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
  const listScrollRef = useRef<ScrollView | null>(null);
  const detailNavigationSuspended = useRef(false);
  const detailNavigationWasBlurred = useRef(false);
  const detailNavigationResetDone = useRef(false);
  const [scrollStateResetKey, setScrollStateResetKey] = useState(0);
  const currentScrollY = useRef(0);

  const resetGroupListAfterDetailNavigation = useCallback(() => {
    if (detailNavigationResetDone.current) return;

    detailNavigationResetDone.current = true;
    listScrollRef.current?.scrollTo({ y: 0, animated: false });
    currentScrollY.current = 0;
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
  // 동행 탭을 다시 누르면 세그먼트·카테고리를 기본값(소모임·전체)으로 되돌린다
  useTabReselect(() => {
    setSection("groups");
    setCategory("all");
  });
  const isError = overview.isError;
  const groups = (overview.data?.groups ?? []).filter(
    (group) => category === "all" || group.category === category,
  );
  const serviceItems = overview.data?.services ?? [];
  const myGroups = isError ? [] : (overview.data?.myGroups ?? []);
  const isLoading = overview.isPending && !isError;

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
      if (Platform.OS === "web") {
        listScrollRef.current?.scrollTo({ y: 0, animated: false });
        currentScrollY.current = 0;
      }
      navigation.dispatch({
        type: "PUSH",
        payload: { name: "[id]", params: { id } },
      });
    },
    [navigation],
  );

  const hasCategoryFilter = section === "groups";
  const isCurrentSectionEmpty =
    section === "service"
      ? serviceItems.length === 0
      : section === "mine"
        ? myGroups.length === 0
        : groups.length === 0;

  return (
    <StickyHeaderScreen
      testID="screen-group"
      title="동행"
      subtitle="소모임과 봉사로 함께 걸어가요"
      scrollRef={listScrollRef}
      scrollStateResetKey={scrollStateResetKey}
      refreshing={overview.isRefetching}
      onRefresh={() => void overview.refetch()}
      onEndReached={() => {
        if (
          section === "groups" &&
          overview.hasNextPage &&
          !overview.isFetchingNextPage
        ) {
          void overview.fetchNextPage();
        }
      }}
      stickyControls={
        <View testID="group-sticky-controls-content">
          <SegmentedTabs
            items={sections}
            active={section}
            onChange={setSection}
            style={[styles.segmented, { height: scaleForFont(40) }]}
            testIDPrefix="group-section"
          />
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
                ? { pathname: "/modal/group-new", params: { kind: "service" } }
                : "/modal/group-new",
            )
          }
        />
      }
    >
      <View
        style={[
          styles.list,
          !isLoading && (isError || isCurrentSectionEmpty)
            ? styles.listEmpty
            : null,
        ]}
        testID="group-scroll-content"
      >
        {isLoading ? (
          <View style={styles.loading}>
            <ListSkeleton rows={4} thumbnail={false} />
          </View>
        ) : isError ? (
          <ErrorState
            message="네트워크 연결을 확인하고 다시 시도해주세요."
            onRetry={() => overview.refetch()}
          />
        ) : section === "service" ? (
          serviceItems.length === 0 ? (
            <Empty
              icon="groups"
              title="등록된 봉사활동이 없어요"
              description="새로운 봉사활동이 등록되면 안내해 드릴게요."
            />
          ) : (
            <FadeInList style={[styles.myListWrap, styles.cardList]}>
              {serviceItems.map((item) => (
                <CompanionCard
                  key={item.id}
                  kind="service"
                  item={item}
                  onPress={() => openGroupDetail(item.linkedGroupId)}
                />
              ))}
            </FadeInList>
          )
        ) : section === "mine" ? (
          <FadeInList
            style={[
              styles.myListWrap,
              myGroups.length > 0 ? styles.cardList : null,
            ]}
            testID="group-my-list"
          >
            {myGroups.length === 0 ? (
              <Empty
                icon="groups"
                title="참여 중인 소모임이 없어요"
                description="관심 있는 소모임에 참여해 보세요"
              />
            ) : (
              myGroups.map((group) => (
                <CompanionCard
                  key={group.id}
                  kind="group"
                  item={group}
                  categoryName={groupCategoryName(
                    group.category,
                    categoryOptions,
                  )}
                  onPress={() => openGroupDetail(group.id)}
                />
              ))
            )}
          </FadeInList>
        ) : groups.length === 0 ? (
          <Empty
            icon="groups"
            title="등록된 소모임이 없어요"
            description="소모임을 개설하거나 관심 있는 모임에 참여해보세요."
          />
        ) : (
          <FadeInList style={styles.cardList} testID="group-list">
            {groups.map((group) => (
              <CompanionCard
                key={group.id}
                kind="group"
                item={group}
                categoryName={groupCategoryName(
                  group.category,
                  categoryOptions,
                )}
                onPress={() => openGroupDetail(group.id)}
              />
            ))}
          </FadeInList>
        )}
        {section === "groups" && !isLoading && !isError && groups.length > 0 ? (
          <LoadMoreFooter
            state={
              overview.isFetchingNextPage
                ? "loading"
                : overview.isFetchNextPageError
                  ? "error"
                  : overview.hasNextPage
                    ? "idle"
                    : "end"
            }
            endText="마지막 소모임이에요"
            onRetry={() => void overview.fetchNextPage()}
            testID="group-load-more"
          />
        ) : null}
      </View>
    </StickyHeaderScreen>
  );
}

/** "9자리 남음" — 정원이 찼으면 "자리가 없어요". */
function remainingSeatsLabel(current: number, max: number) {
  const remaining = max - current;
  return remaining > 0 ? `${remaining}자리 남음` : "자리가 없어요";
}

/** 일정·장소 한 줄. 둘 다 없으면 빈 글자(줄을 그리지 않는다). */
function scheduleLocationLabel(schedule: string, location: string) {
  return [schedule.trim(), location.trim()].filter(Boolean).join(" · ");
}

/**
 * 모임 한 장 = 누르기 카드: 배지 → 이름 → 일정·장소 → 인원 막대와 남은 자리.
 * 동행에는 사진이 없다(서버에 이미지 필드 없음).
 */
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
  const closed = groupStatus === "closed" || groupStatus === "rejected";
  const testID = isService
    ? `group-service-card-${props.item.id}`
    : `group-card-${props.item.id}`;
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
  const { currentMembers, maxMembers } = props.item;
  const whereWhen = scheduleLocationLabel(
    props.item.schedule,
    props.item.location,
  );
  const memberLabel = `${isService ? "참여 " : ""}${currentMembers} / ${maxMembers}명`;
  const seatsLabel = remainingSeatsLabel(currentMembers, maxMembers);

  return (
    // 끝난 모임은 일부러 덜 보이게 카드 전체를 흐린다(디자인 시스템 opacity-disabled).
    <View style={[styles.cardWrap, closed ? styles.closedCard : null]}>
      <Card
        variant="press"
        testID={testID}
        onPress={props.onPress}
        accessibilityLabel={[
          props.item.name,
          statusLabel,
          whereWhen,
          memberLabel,
          seatsLabel,
        ]
          .filter(Boolean)
          .join(", ")}
      >
        <View style={styles.cardBadges}>
          <Badge tone={statusTone}>{statusLabel}</Badge>
          {props.kind === "group" ? (
            <Badge tone="neutral">{props.categoryName}</Badge>
          ) : null}
        </View>
        <AppText
          variant="body"
          weight="semibold"
          numberOfLines={2}
          style={styles.cardTitle}
        >
          {props.item.name}
        </AppText>
        {whereWhen ? (
          <AppText
            variant="label"
            tone="muted"
            numberOfLines={1}
            testID={`${testID}-where`}
          >
            {whereWhen}
          </AppText>
        ) : null}
        {/* 인원·남은 자리는 카드 낭독 이름에 이미 있어 막대는 따로 읽지 않는다(TalkBack 중복 방지). */}
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <ProgressBar
            testID={`${testID}-member-count`}
            value={maxMembers > 0 ? (currentMembers / maxMembers) * 100 : 0}
            label={memberLabel}
            valueText={seatsLabel}
            style={styles.cardProgress}
          />
        </View>
      </Card>
    </View>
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
  myListWrap: {
    flex: 1,
  },
  loading: {
    paddingTop: theme.spacing[2],
  },
  cardList: {
    marginHorizontal: theme.layout.screenX,
    gap: theme.spacing[3],
  },
  cardWrap: {
    alignSelf: "stretch",
  },
  closedCard: {
    opacity: theme.opacity.disabled,
  },
  cardBadges: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: theme.spacing[2],
  },
  cardTitle: {
    marginTop: theme.spacing[2],
  },
  cardProgress: {
    marginTop: theme.spacing[3],
  },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingTop: 32,
    paddingBottom: 100,
  },
  emptyWrapExpanded: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingTop: 32,
    paddingBottom: 100,
  },
});
