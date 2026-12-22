import { AppIcon } from "@/components/ui/app-icon";
import { router, useLocalSearchParams } from "expo-router";
import { useRouteBase } from "../../lib/routeBase";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import {
  useLifeStudyOverview,
  useManagedLifeStudyCohorts,
  useMyLifeStudies,
} from "../../hooks/useLifeStudyCourses";
import {
  useAndroidBottomInset,
  withBottomInset,
} from "../../hooks/useAndroidBottomInset";
import { useMotionRouteParam } from "../../hooks/useMotionRouteParam";
import { useTabReselect } from "../../hooks/useTabReselect";
import { useScaleHeightForFont } from "../../lib/fontScale";
import type {
  LifeStudyOverview,
  LifeStudyOverviewCourse,
} from "../../types/lifeStudy";
import { StickyHeaderScreen } from "../layout/StickyHeaderScreen";
import {
  AppText,
  Badge,
  Button,
  Card,
  CardTitleRow,
  Empty,
  ErrorState,
  FadeInList,
  ListSkeleton,
  MotionPressable,
  SegmentedTabs,
} from "../ui";
import {
  buildMyLifeStudySections,
  cohortLabel,
  courseMetaLine,
  coursePeopleLine,
  coursePeriodLabel,
  courseStartLine,
  courseWeeklyLabel,
  deadlineLabel,
  groupCoursesByKind,
  joinParts,
  type MyLifeStudyRow,
  type MyLifeStudySection,
} from "./lifeStudyFormat";
import { CohortTitle, MetaLine, SeatBar } from "./LifeStudyCardParts";
import { MyCourseCard } from "./MyCourseCard";
import { isQueryFailed, isQueryOffline } from "../../lib/queryState";

export type LifeStudySegment = "open" | "all" | "mine";

const segments: readonly { key: LifeStudySegment; label: string }[] = [
  { key: "open", label: "신청 가능" },
  { key: "all", label: "전체 과정" },
  { key: "mine", label: "내 수강" },
];

const SEGMENT_STICKY_HEIGHT = 60;

function routeSegment(value?: string): LifeStudySegment {
  return value === "all" || value === "mine" ? value : "open";
}

export function LifeStudyListScreen() {
  const scaleForFont = useScaleHeightForFont();
  const params = useLocalSearchParams<{ segment?: string }>();
  const overview = useLifeStudyOverview();
  const mine = useMyLifeStudies();
  const managed = useManagedLifeStudyCohorts();
  const [segment, setSegment] = useMotionRouteParam<LifeStudySegment>(
    routeSegment(params.segment),
    (next) => {
      router.setParams({ segment: next === "open" ? undefined : next });
    },
  );
  // 삶공부 탭을 다시 누르면 첫 세그먼트(신청 가능)로 돌아간다
  useTabReselect(() => setSegment("open"));

  const current = segment === "mine" ? mine : overview;
  const androidBottomInset = useAndroidBottomInset();

  return (
    <StickyHeaderScreen
      testID="screen-faith"
      title="삶공부"
      subtitle="말씀으로 배우고 삶으로 자라가요"
      refreshing={current.isRefetching}
      onRefresh={() => {
        void current.refetch();
        if (segment === "mine") void managed.refetch();
      }}
      stickyControls={
        <SegmentedTabs
          items={segments}
          active={segment}
          onChange={setSegment}
          style={[styles.segmented, { height: scaleForFont(40) }]}
          testIDPrefix="life-study-segment"
        />
      }
      stickyControlsHeight={scaleForFont(SEGMENT_STICKY_HEIGHT)}
      stickyControlsHideMode="direction"
      contentContainerStyle={withBottomInset(styles.body, androidBottomInset)}
    >
      {segment === "mine" ? (
        <MyCourses
          query={mine}
          managed={managed.data ?? []}
          onOpenCourses={() => setSegment("open")}
        />
      ) : overview.isPending && !isQueryOffline(overview) ? (
        <ListSkeleton rows={4} thumbnail={false} testID="life-study-skeleton" />
      ) : isQueryOffline(overview) ||
        isQueryFailed(overview) ||
        !overview.data ? (
        <ErrorState
          message="삶공부 정보를 불러오지 못했어요. 다시 시도해주세요."
          error={overview.error}
          onRetry={() => void overview.refetch()}
        />
      ) : (
        <CourseList
          data={overview.data}
          segment={segment}
          onRetry={() => void overview.refetch()}
        />
      )}
    </StickyHeaderScreen>
  );
}

function CourseList({
  data,
  segment,
  onRetry,
}: {
  data: LifeStudyOverview;
  onRetry: () => void;
  segment: Exclude<LifeStudySegment, "mine">;
}) {
  const courses = segment === "open" ? data.openCourses : data.courses;
  const failed =
    segment === "open" ? data.openCoursesFailed : data.coursesFailed;
  const sections = groupCoursesByKind(courses);

  return (
    <View style={styles.fill}>
      {/* 필수 과정 진행은 과정 목록(수료 배지)과 함께 볼 때 뜻이 맞아 전체 과정에만 둔다 */}
      {segment === "all" && data.path.totalRequired > 0 ? (
        <PathCard path={data.path} />
      ) : null}
      {courses.length === 0 && failed ? (
        <ErrorState
          message="삶공부 정보를 불러오지 못했어요. 다시 시도해주세요."
          onRetry={onRetry}
          testID="life-study-courses-error"
        />
      ) : courses.length === 0 ? (
        <Empty
          icon="book-open-page-variant-outline"
          title={
            segment === "open"
              ? "지금 신청 가능한 과정이 없어요"
              : "개설된 과정이 없어요"
          }
          description="다음 기수가 열리면 알려 드릴게요"
          testID={
            segment === "open"
              ? "life-study-open-courses-empty"
              : "life-study-courses-empty"
          }
        />
      ) : (
        <FadeInList testID={`life-study-${segment}-list`}>
          {sections.map((section) => (
            <View
              key={section.kind}
              style={styles.kindSection}
              testID={`life-study-section-${section.kind}`}
            >
              <AppText
                variant="heading"
                accessibilityRole="header"
                style={styles.kindTitle}
              >
                {section.title}
              </AppText>
              {segment === "open" ? (
                section.courses.map((course) => (
                  <OpenCourseCard
                    key={course.cohortId ?? course.id}
                    course={course}
                  />
                ))
              ) : (
                <CourseRows courses={section.courses} />
              )}
            </View>
          ))}
        </FadeInList>
      )}
    </View>
  );
}

/**
 * 진행 강조 카드(화면당 하나): 필수 과정 수료 수와 막대, 다음 추천.
 * 0% 면 빈 막대 대신 "아직 수료한 과정이 없어요" 한 줄을 보인다.
 */
function PathCard({ path }: { path: LifeStudyOverview["path"] }) {
  const percent = Math.round(
    (path.completedRequired / path.totalRequired) * 100,
  );
  return (
    <Card variant="accent" style={styles.pathCard} testID="life-study-path">
      <View style={styles.pathTop}>
        <AppText variant="body" weight="semibold" style={styles.pathTitle}>
          필수 과정{" "}
          <AppText variant="body" weight="bold" tone="brand">
            {path.completedRequired}
          </AppText>{" "}
          / {path.totalRequired} 수료
        </AppText>
      </View>
      {percent > 0 ? (
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: percent }}
          style={styles.track}
          testID="life-study-path-progress"
        >
          <View style={[styles.trackFill, { width: `${percent}%` }]} />
        </View>
      ) : (
        <AppText
          variant="label"
          tone="muted"
          testID="life-study-path-none"
          style={styles.pathNone}
        >
          아직 수료한 과정이 없어요
        </AppText>
      )}
      {path.nextRecommendation ? (
        <AppText variant="label" tone="muted" style={styles.pathNext}>
          다음 추천 ·{" "}
          <AppText variant="label" weight="semibold">
            {path.nextRecommendation}
          </AppText>
        </AppText>
      ) : null}
    </Card>
  );
}

/**
 * 신청 가능 카드: 마감 배지(D-day) → "N기 과정명" → 일정 줄 → 강사·팀장 줄 → 신청 인원 막대.
 * › 는 제목 줄 오른쪽에 두어 아래 막대가 카드 끝까지 간다.
 */
function OpenCourseCard({ course }: { course: LifeStudyOverviewCourse }) {
  const href = course.cohortId
    ? (`/life-study/${course.id}?cohortId=${course.cohortId}` as const)
    : (`/life-study/${course.id}` as const);
  const testID = `life-study-row-${course.cohortId ?? course.id}`;
  const deadline = deadlineLabel(course.applicationEndDate);
  const schedule = courseStartLine(course);
  const people = coursePeopleLine(course);
  return (
    <Card
      variant="press"
      chevron={false}
      onPress={() => router.push(href)}
      style={styles.courseCard}
      testID={testID}
    >
      <View style={styles.badgeRow}>
        <Badge tone={deadline ? "warning" : "success"}>
          {deadline ?? "신청 가능"}
        </Badge>
      </View>
      <CardTitleRow>
        <CohortTitle
          cohort={cohortLabel(course.cohortNumber)}
          title={course.title}
        />
      </CardTitleRow>
      {schedule ? (
        <MetaLine
          icon="calendar"
          text={schedule}
          testID={`${testID}-schedule`}
        />
      ) : null}
      {people ? (
        <MetaLine
          icon="person-outline"
          text={people}
          testID={`${testID}-people`}
        />
      ) : null}
      <SeatBar course={course} testID={`${testID}-seats`} />
    </Card>
  );
}

/** 전체 과정 상태 배지: 수료 / N기 모집 중 / 모집 전. */
function courseStatusBadge(course: LifeStudyOverviewCourse) {
  if (course.status === "completed") {
    return { tone: "success" as const, label: "수료" };
  }
  if (course.cohortId) {
    const cohort = cohortLabel(course.cohortNumber);
    return {
      tone: "info" as const,
      label: cohort ? `${cohort} 모집 중` : "모집 중",
    };
  }
  return { tone: "neutral" as const, label: "모집 전" };
}

/** 전체 과정: 한 묶음을 카드 하나 안의 줄로. 줄마다 과정명 · 주 수·강사 · 오른쪽 상태 배지. */
function CourseRows({
  courses,
}: {
  courses: readonly LifeStudyOverviewCourse[];
}) {
  return (
    <Card variant="view" style={styles.rowsCard}>
      {courses.map((course, index) => {
        const badge = courseStatusBadge(course);
        // 과정 단위 응답에는 강사가 없어 팀장이 있으면 함께 적는다
        const meta = courseMetaLine(course, { withCohort: false });
        return (
          <MotionPressable
            key={course.id}
            accessibilityRole="button"
            onPress={() => router.push(`/life-study/${course.id}`)}
            style={({ pressed }) => [
              styles.courseRow,
              index < courses.length - 1 ? styles.courseRowBorder : null,
              pressed ? styles.courseRowPressed : null,
            ]}
            testID={`life-study-row-${course.id}`}
          >
            <View style={styles.courseRowText}>
              <AppText variant="body" weight="semibold" numberOfLines={1}>
                {course.title}
              </AppText>
              {meta ? (
                <AppText variant="label" tone="muted" numberOfLines={1}>
                  {meta}
                </AppText>
              ) : null}
            </View>
            {/* Badge 는 alignSelf: flex-start 라 줄 가운데에 맞추려면 감싼다 */}
            <View testID={`life-study-row-${course.id}-badge`}>
              <Badge tone={badge.tone}>{badge.label}</Badge>
            </View>
            <AppIcon
              name="chevron-right"
              size={20}
              color={theme.colors.borderStrong}
            />
          </MotionPressable>
        );
      })}
    </Card>
  );
}

/** 고른 칸에 카드가 없을 때 짧은 안내 한 줄. */
const MINE_EMPTY = {
  applications: "신청 중인 과정이 없어요",
  ongoing: "수강 중인 과정이 없어요",
  completed: "아직 수료한 과정이 없어요",
} as const;

const MINE_FILTERS = [
  { key: "applications", label: "신청 중" },
  { key: "ongoing", label: "수강 중" },
  { key: "completed", label: "수료" },
] as const;

/** 처음 고를 칸: 수강 중 → 신청 중 → 수료 중 카드가 있는 첫 칸. */
function defaultMineFilter(
  sections: MyLifeStudySection[],
): MyLifeStudySection["key"] {
  const has = (key: MyLifeStudySection["key"]) =>
    sections.some((section) => section.key === key);
  if (has("ongoing")) return "ongoing";
  if (has("applications")) return "applications";
  if (has("completed")) return "completed";
  return "ongoing";
}

/**
 * 내 수강 요약이자 고르기: 신청 중 · 수강 중 · 수료 수. 누르면 아래 목록이 그 상태만 보인다.
 * 0개인 칸도 누를 수 있고(흐리게 하면 글자가 안 읽혀 회색 글자로만 둔다), 누르면 그 상태의 빈 화면 안내가 보인다.
 */
function MySummaryFilter({
  sections,
  active,
  onChange,
}: {
  sections: MyLifeStudySection[];
  active: MyLifeStudySection["key"];
  onChange: (key: MyLifeStudySection["key"]) => void;
}) {
  const count = (key: MyLifeStudySection["key"]) =>
    sections.find((section) => section.key === key)?.rows.length ?? 0;
  return (
    <Card
      variant="view"
      style={styles.summaryCard}
      testID="life-study-mine-summary"
    >
      {MINE_FILTERS.map((filter) => {
        const value = count(filter.key);
        const selected = filter.key === active;
        return (
          <MotionPressable
            key={filter.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={`${filter.label} ${value}개`}
            onPress={() => onChange(filter.key)}
            style={[styles.stat, selected ? styles.statSelected : null]}
            testID={`life-study-mine-summary-${filter.key}`}
          >
            <AppText
              variant="heading"
              weight="bold"
              tone={selected ? "brand" : value > 0 ? "primary" : "muted"}
            >
              {value}
            </AppText>
            <AppText variant="label" tone={selected ? "brand" : "muted"}>
              {filter.label}
            </AppText>
          </MotionPressable>
        );
      })}
    </Card>
  );
}

/** 내 수강 카드. 누르면 그 기수의 과정 소개로 간다. */
function MyCourseLink({
  row,
  section,
}: {
  row: MyLifeStudyRow;
  section: MyLifeStudySection["key"];
}) {
  const href = row.courseId
    ? row.cohortId
      ? (`/life-study/${row.courseId}?cohortId=${row.cohortId}` as const)
      : (`/life-study/${row.courseId}` as const)
    : undefined;
  return (
    <MyCourseCard
      row={row}
      section={section}
      onPress={href ? () => router.push(href) : undefined}
      style={styles.mineCard}
      testID={`life-study-mine-${row.key}`}
    />
  );
}

/**
 * 담당 기수(내가 팀장인 진행 중 기수). 없으면 아무것도 그리지 않는다.
 * "N기 과정명" → 수업 요일·기간 → 신청 인원 막대 → 출석체크 버튼.
 */
function ManagedCohorts({
  cohorts,
}: {
  cohorts: readonly LifeStudyOverviewCourse[];
}) {
  const routeBase = useRouteBase();
  if (cohorts.length === 0) return null;
  return (
    <View style={styles.kindSection} testID="life-study-managed-list">
      <AppText
        variant="heading"
        accessibilityRole="header"
        style={styles.kindTitle}
      >
        내가 담당하는 기수
      </AppText>
      {cohorts.map((course) => {
        const key = course.cohortId ?? course.id;
        const cohort = cohortLabel(course.cohortNumber);
        const schedule = joinParts([
          courseWeeklyLabel(course).replace(/ · \d+주$/, ""),
          coursePeriodLabel(course),
        ]);
        return (
          <Card
            key={key}
            chevron={false}
            onPress={() =>
              router.push(
                `/life-study/${course.id}?cohortId=${course.cohortId ?? ""}`,
              )
            }
            style={styles.courseCard}
            testID={`life-study-managed-${key}`}
          >
            <CardTitleRow>
              <CohortTitle cohort={cohort} title={course.title} />
            </CardTitleRow>
            {schedule ? (
              <MetaLine
                icon="calendar"
                text={schedule}
                testID={`life-study-managed-${key}-schedule`}
              />
            ) : null}
            <SeatBar
              course={course}
              showSeats={false}
              testID={`life-study-managed-${key}-seats`}
            />
            {course.cohortId ? (
              <View style={styles.cardAction}>
                <Button
                  variant="secondary"
                  testID={`life-study-managed-${key}-attendance`}
                  onPress={() =>
                    router.push({
                      pathname: `${routeBase}/life-study/attendance`,
                      params: {
                        cohortId: course.cohortId,
                        title: [course.title, cohort]
                          .filter(Boolean)
                          .join(" · "),
                      },
                    })
                  }
                >
                  출석체크
                </Button>
              </View>
            ) : null}
          </Card>
        );
      })}
    </View>
  );
}

function MyCourses({
  query,
  managed,
  onOpenCourses,
}: {
  query: ReturnType<typeof useMyLifeStudies>;
  managed: readonly LifeStudyOverviewCourse[];
  onOpenCourses: () => void;
}) {
  const sections = buildMyLifeStudySections(query.data);
  const [picked, setPicked] = useState<MyLifeStudySection["key"]>();
  const active = picked ?? defaultMineFilter(sections);
  if (query.isPending && !isQueryOffline(query)) {
    return (
      <ListSkeleton rows={3} thumbnail={false} testID="life-study-skeleton" />
    );
  }
  if (isQueryOffline(query) || isQueryFailed(query)) {
    return (
      <ErrorState
        message="수강 내역을 불러오지 못했어요. 다시 시도해주세요."
        error={query.error}
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (sections.length === 0 && managed.length === 0) {
    return (
      <Empty
        icon="book-open-page-variant-outline"
        title="수강 중인 과정이 없어요"
        description="신청 가능한 과정을 둘러보세요"
        actionLabel="과정 보러 가기"
        onAction={onOpenCourses}
        testID="life-study-mine-empty"
      />
    );
  }
  const rows = sections.find((section) => section.key === active)?.rows ?? [];
  return (
    <FadeInList testID="life-study-mine-list">
      <ManagedCohorts cohorts={managed} />
      {sections.length > 0 ? (
        <View style={styles.kindSection}>
          <MySummaryFilter
            sections={sections}
            active={active}
            onChange={setPicked}
          />
          {rows.length > 0 ? (
            <View
              style={styles.mineRows}
              testID={`life-study-mine-section-${active}`}
            >
              {rows.map((row) => (
                <MyCourseLink key={row.key} row={row} section={active} />
              ))}
            </View>
          ) : (
            <AppText
              variant="label"
              tone="muted"
              style={styles.mineEmpty}
              testID={`life-study-mine-section-${active}-empty`}
            >
              {MINE_EMPTY[active]}
            </AppText>
          )}
        </View>
      ) : null}
    </FadeInList>
  );
}

const styles = StyleSheet.create({
  // 떠 있는 탭바에 마지막 카드가 가리지 않게 홈 탭과 같은 아래 여백을 둔다
  body: {
    flexGrow: 1,
    paddingBottom: 112,
  },
  fill: {
    flexGrow: 1,
  },
  segmented: {
    flexShrink: 0,
    height: 40,
    marginHorizontal: theme.layout.screenX,
    marginTop: theme.spacing[1],
    marginBottom: theme.spacing[3],
  },
  pathCard: {
    marginHorizontal: theme.layout.screenX,
    marginBottom: theme.spacing[2],
  },
  pathTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing[2],
    marginBottom: theme.spacing[3],
  },
  pathTitle: {
    flexShrink: 1,
  },
  track: {
    height: theme.spacing[2],
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
    overflow: "hidden",
  },
  trackFill: {
    height: "100%",
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primary,
  },
  pathNone: {
    marginTop: -theme.spacing[1],
  },
  pathNext: {
    marginTop: theme.spacing[3],
  },
  kindSection: {
    marginTop: theme.spacing[4],
    gap: theme.layout.listGap,
  },
  kindTitle: {
    marginHorizontal: theme.layout.screenX,
  },
  courseCard: {
    gap: 2,
    marginHorizontal: theme.layout.screenX,
  },
  badgeRow: {
    flexDirection: "row",
    marginBottom: theme.spacing[2],
  },
  rowsCard: {
    marginHorizontal: theme.layout.screenX,
    paddingVertical: theme.spacing[1],
  },
  courseRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
    minHeight: theme.layout.touchTarget,
    paddingVertical: theme.spacing[3],
  },
  courseRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surfaceSubtle,
  },
  courseRowPressed: {
    opacity: 0.6,
  },
  courseRowText: {
    flex: 1,
    gap: 2,
  },
  mineEmpty: {
    textAlign: "center",
    paddingVertical: theme.spacing[6],
  },
  mineRows: {
    gap: theme.layout.listGap,
  },
  cardAction: {
    marginTop: theme.spacing[3],
  },
  mineCard: {
    marginHorizontal: theme.layout.screenX,
  },
  summaryCard: {
    flexDirection: "row",
    gap: theme.spacing[1],
    marginHorizontal: theme.layout.screenX,
    padding: theme.spacing[1],
  },
  stat: {
    flex: 1,
    alignItems: "center",
    gap: 2,
    paddingVertical: theme.spacing[3],
    borderRadius: theme.radius.md,
  },
  statSelected: {
    backgroundColor: theme.colors.primarySubtle,
  },
});
