import { AppIcon } from "@/components/ui/app-icon";
import { useRef } from "react";
import { BlurTargetView } from "expo-blur";
import { router } from "expo-router";
import { RefreshControl, StyleSheet, View } from "react-native";
import { Screen } from "../../src/components/layout/Screen";
import {
  cohortLabel,
  formatMonthDay,
  joinParts,
  textOf,
} from "../../src/components/life-study/lifeStudyFormat";
import {
  AppText,
  Badge,
  Card,
  Empty,
  ErrorState,
  FadeInList,
  ListSkeleton,
  GlassTopBar,
  MotionPressable,
  useGlassTopBarScroll,
} from "../../src/components/ui";
import { theme } from "../../src/constants/theme";
import { useMyLifeStudies } from "../../src/hooks/useLifeStudyCourses";
import { PageScrollView } from "../../src/components/ui/no-scroll-edge";
import { usePullRefresh } from "../../src/hooks/usePullRefresh";
import { isQueryFailed, isQueryOffline } from "../../src/lib/queryState";

type CourseRow = {
  key: string;
  name: string;
  meta: string;
  /** 과정 소개 화면 주소. 서버가 과정 id 를 주지 않으면 없고, 그 줄은 누를 수 없다. */
  href?: CourseHref;
};

type CourseHref = `/mypage/life-study/${string}`;

/**
 * 과정 소개는 마이페이지 스택에 쌓는다(src/lib/routeBase.ts). 탭 주소로 가면 마이페이지가 닫혀
 * 뒤로가기가 홈으로 간다. 기수가 있으면 그 기수로 연다.
 */
function courseHref(lifeStudyId: unknown, cohortId: unknown) {
  const courseId = textOf(lifeStudyId);
  if (!courseId) return undefined;
  const cohort = textOf(cohortId);
  return (
    cohort
      ? `/mypage/life-study/${courseId}?cohortId=${cohort}`
      : `/mypage/life-study/${courseId}`
  ) as CourseHref;
}

const STATUS_LABEL = {
  applications: "신청 중",
  ongoing: "수강중",
  completed: "수료",
} as const;

const openCourses = () => router.push("/life-study");

export default function LifeStudyHistoryScreen() {
  const history = useMyLifeStudies();

  const ongoing: CourseRow[] = (history.data?.ongoing ?? []).map(
    (item, index) => ({
      key: `ongoing-${textOf(item.cohortId) ?? index}`,
      name: textOf(item.name) ?? "이름 없는 과정",
      meta: joinParts([cohortLabel(item.cohortNumber), textOf(item.period)]),
      href: courseHref(item.lifeStudyId, item.cohortId),
    }),
  );
  const applications: CourseRow[] = (history.data?.applications ?? []).map(
    (item, index) => {
      const start = formatMonthDay(textOf(item.startDate));
      return {
        key: `applications-${textOf(item.cohortId) ?? index}`,
        name: textOf(item.name) ?? "이름 없는 과정",
        meta: joinParts([
          cohortLabel(item.cohortNumber),
          start ? `${start} 개강` : undefined,
        ]),
        href: courseHref(item.lifeStudyId, item.cohortId),
      };
    },
  );
  const completed: CourseRow[] = (history.data?.completed ?? []).map(
    (item, index) => {
      const completedAt = textOf(item.completedAt);
      return {
        key: `completed-${textOf(item.cohortId) ?? index}`,
        name: textOf(item.name) ?? "이름 없는 과정",
        meta: joinParts([
          cohortLabel(item.cohortNumber),
          completedAt ? `${completedAt} 수료` : undefined,
        ]),
        href: courseHref(item.lifeStudyId, item.cohortId),
      };
    },
  );
  const isEmpty =
    history.isSuccess &&
    applications.length === 0 &&
    ongoing.length === 0 &&
    completed.length === 0;
  const blurTarget = useRef<View | null>(null);
  const pull = usePullRefresh(() => history.refetch());
  const glass = useGlassTopBarScroll({
    contentPaddingTop: theme.spacing["2"],
  });

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        <BlurTargetView ref={blurTarget} style={styles.root}>
          <PageScrollView
            {...glass.scrollProps}
            contentContainerStyle={[styles.body, glass.contentStyle]}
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
            {history.isPending && !isQueryOffline(history) ? (
              <ListSkeleton rows={3} thumbnail={false} />
            ) : null}
            {isQueryOffline(history) || isQueryFailed(history) ? (
              <ErrorState
                message="수강 내역을 불러오지 못했어요. 다시 시도해주세요."
                onRetry={() => void history.refetch()}
              />
            ) : null}
            {isEmpty ? (
              <Empty
                icon="book-open-page-variant-outline"
                title="수강 내역이 없어요"
                description="지금 신청 가능한 과정을 둘러보세요."
                actionLabel="과정 보기"
                onAction={openCourses}
                testID="life-study-history-empty"
              />
            ) : null}
            {history.isSuccess && !isEmpty ? (
              <FadeInList style={styles.stack}>
                {applications.length > 0 ? (
                  <CourseGroup
                    title="신청 중"
                    rows={applications}
                    status="applications"
                  />
                ) : null}
                <CourseGroup
                  title="수강 중"
                  rows={ongoing}
                  status="ongoing"
                  emptyText="지금 수강 중인 과정이 없어요."
                />
                <CourseGroup
                  title="수료"
                  rows={completed}
                  status="completed"
                  emptyText="아직 수료한 과정이 없어요."
                />
              </FadeInList>
            ) : null}
          </PageScrollView>
        </BlurTargetView>
        <GlassTopBar
          title="삶공부 수강 내역"
          back
          blurTarget={blurTarget}
          testID="life-study-history-top-bar"
        />
      </View>
    </Screen>
  );
}

function CourseGroup({
  title,
  rows,
  status,
  emptyText,
}: {
  title: string;
  rows: CourseRow[];
  status: keyof typeof STATUS_LABEL;
  /** 빈 묶음에 보일 글. 비면 묶음을 그리지 않는 쪽에서 정한다. */
  emptyText?: string;
}) {
  const statusLabel = STATUS_LABEL[status];
  return (
    <View style={styles.group} testID={`life-study-history-${status}`}>
      <AppText
        variant="label"
        weight="semibold"
        tone="muted"
        style={styles.groupTitle}
      >
        {`${title} · ${rows.length}`}
      </AppText>
      {rows.length === 0 ? (
        // 빈 묶음은 회색 한 줄로 줄여 다른 묶음의 과정이 밀려 내려가지 않게 한다.
        <Empty
          size="section"
          title={emptyText ?? "아직 없어요."}
          actionLabel="과정 보기"
          onAction={openCourses}
          testID={`life-study-history-${status}-empty`}
        />
      ) : (
        <Card variant="view" style={styles.groupCard}>
          {rows.map((row, index) => {
            const { href } = row;
            return (
              <MotionPressable
                key={row.key}
                accessibilityRole={href ? "link" : undefined}
                accessibilityLabel={
                  href
                    ? `${row.name}, ${statusLabel}, 과정 소개 보기`
                    : undefined
                }
                disabled={!href}
                onPress={href ? () => router.push(href) : undefined}
                style={styles.rowPress}
                testID={`life-study-history-row-${row.key}`}
              >
                <View
                  style={[
                    styles.row,
                    index === rows.length - 1 ? null : styles.rowDivider,
                  ]}
                >
                  <View style={styles.rowText}>
                    <AppText variant="body" weight="semibold">
                      {row.name}
                    </AppText>
                    {row.meta ? (
                      <AppText variant="label" tone="muted">
                        {row.meta}
                      </AppText>
                    ) : null}
                  </View>
                  {/* Badge 는 위쪽에 붙는 기본값이라 칸에 담아 세로 가운데에 둔다 */}
                  <View style={styles.badgeSlot}>
                    <Badge tone={status === "ongoing" ? "info" : "neutral"}>
                      {statusLabel}
                    </Badge>
                  </View>
                  {href ? (
                    <AppIcon
                      name="chevron-right"
                      size={20}
                      color={theme.colors.borderStrong}
                    />
                  ) : null}
                </View>
              </MotionPressable>
            );
          })}
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  body: {
    flexGrow: 1,
    paddingHorizontal: theme.layout.screenX,
    paddingBottom: theme.spacing["8"],
  },
  stack: {
    gap: theme.spacing["6"],
  },
  group: {
    gap: theme.spacing["2"],
  },
  groupTitle: {
    paddingHorizontal: theme.spacing["1"],
  },
  groupCard: {
    paddingVertical: 0,
  },
  // 카드 안쪽 여백까지 눌리게 줄을 카드 폭만큼 넓힌다
  rowPress: {
    marginHorizontal: -theme.layout.cardPadding,
    paddingHorizontal: theme.layout.cardPadding,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing["3"],
    paddingVertical: theme.spacing["4"],
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  badgeSlot: {
    justifyContent: "center",
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
});
