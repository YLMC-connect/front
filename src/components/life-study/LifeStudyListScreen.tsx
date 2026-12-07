import { router, useLocalSearchParams } from "expo-router";
import { useRouteBase } from "../../lib/routeBase";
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
import { AppIcon } from "../ui/app-icon";
import {
  AppText,
  Button,
  Card,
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
  courseWeeklyLabel,
  formatMonthDay,
  groupCoursesByKind,
  seatsLeft,
  type MyLifeStudyRow,
  type MyLifeStudySection,
} from "./lifeStudyFormat";
import { CohortTitle, StatBoxes } from "./LifeStudyCardParts";
import { MyCourseCard } from "./MyCourseCard";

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
        <MyCourses query={mine} managed={managed.data ?? []} />
      ) : overview.isPending ? (
        <ListSkeleton rows={4} thumbnail={false} testID="life-study-skeleton" />
      ) : overview.isError || !overview.data ? (
        <ErrorState
          message="삶공부 정보를 불러오지 못했어요. 다시 시도해주세요."
          error={overview.error}
          onRetry={() => void overview.refetch()}
        />
      ) : (
        <CourseList
          data={overview.data}
          segment={segment}
          onOpenMine={() => setSegment("mine")}
        />
      )}
    </StickyHeaderScreen>
  );
}

function CourseList({
  data,
  segment,
  onOpenMine,
}: {
  data: LifeStudyOverview;
  segment: Exclude<LifeStudySegment, "mine">;
  onOpenMine: () => void;
}) {
  const courses = segment === "open" ? data.openCourses : data.courses;
  const sections = groupCoursesByKind(courses);

  return (
    <View style={styles.fill}>
      {data.path.totalRequired > 0 ? (
        <PathCard path={data.path} onOpenHistory={onOpenMine} />
      ) : null}
      {courses.length === 0 ? (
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
                variant="label"
                weight="semibold"
                tone="muted"
                accessibilityRole="header"
                style={styles.kindTitle}
              >
                {section.title}
              </AppText>
              {section.courses.map((course) => (
                <CourseCard
                  key={
                    segment === "open"
                      ? (course.cohortId ?? course.id)
                      : course.id
                  }
                  course={course}
                  open={segment === "open"}
                />
              ))}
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
function PathCard({
  path,
  onOpenHistory,
}: {
  path: LifeStudyOverview["path"];
  /** 같은 화면의 '내 수강' 탭으로 바꾼다. 마이페이지로 나가면 탭 밖이라 뒤로가기가 꼬인다. */
  onOpenHistory: () => void;
}) {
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
        <MotionPressable
          accessibilityRole="link"
          onPress={onOpenHistory}
          style={styles.historyLink}
          testID="life-study-path-history"
        >
          <AppText variant="label" weight="semibold" tone="brand">
            수강 내역
          </AppText>
          <AppIcon
            name="chevron-right"
            size={18}
            color={theme.colors.primaryStrong}
          />
        </MotionPressable>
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
 * 과정 누르기 카드(썸네일 없음).
 * 신청 가능: "1기 과정명" → 강사·팀장 → 두 칸(수업 요일·기간 / 마감·남은 자리).
 * 전체 과정: 과정명 → 주 수·강사·팀장 → 수료 여부.
 */
function CourseCard({
  course,
  open,
}: {
  course: LifeStudyOverviewCourse;
  open: boolean;
}) {
  const href =
    open && course.cohortId
      ? (`/life-study/${course.id}?cohortId=${course.cohortId}` as const)
      : (`/life-study/${course.id}` as const);
  const completed = !open && course.status === "completed";
  const meta = open
    ? coursePeopleLine(course)
    : courseMetaLine(course, { withCohort: false });
  const footer = open
    ? undefined
    : completed
      ? "수료했어요"
      : course.cohortId
        ? "지금 신청할 수 있어요"
        : undefined;
  const testID = `life-study-row-${open ? (course.cohortId ?? course.id) : course.id}`;
  const deadline = formatMonthDay(course.applicationEndDate);
  const seats = seatsLeft(course);

  return (
    <Card
      variant="press"
      onPress={() => router.push(href)}
      style={styles.courseCard}
      testID={testID}
    >
      <CohortTitle
        cohort={open ? cohortLabel(course.cohortNumber) : undefined}
        title={course.title}
        muted={completed}
      />
      {meta ? (
        <AppText variant="label" tone="muted" numberOfLines={1}>
          {meta}
        </AppText>
      ) : null}
      {open ? (
        <StatBoxes
          testID={`${testID}-stats`}
          items={[
            scheduleBox(course),
            {
              key: "deadline",
              value: deadline ? `${deadline} 마감` : "신청 가능",
              sub: seats != null ? `${seats}자리 남음` : undefined,
            },
          ]}
        />
      ) : null}
      {footer ? (
        <AppText
          variant="label"
          tone={completed ? "success" : "primary"}
          style={styles.courseFooter}
        >
          {footer}
        </AppText>
      ) : null}
    </Card>
  );
}

/** 두 칸 중 수업 칸: "매주 토 · 12주" / "11.14 ~ 01.30". 둘 다 모르면 없음. */
function scheduleBox(course: LifeStudyOverviewCourse) {
  const weekly = courseWeeklyLabel(course);
  const period = coursePeriodLabel(course);
  if (!weekly && !period) return undefined;
  return weekly
    ? { key: "schedule", value: weekly, sub: period }
    : { key: "schedule", value: period ?? "" };
}

/**
 * 내 수강 요약(화면당 하나인 강조 카드): 수강 중 · 신청 중 · 수료 수.
 * 숫자는 아래 묶음의 카드 수와 같다.
 */
function MySummaryCard({ sections }: { sections: MyLifeStudySection[] }) {
  const count = (key: MyLifeStudySection["key"]) =>
    sections.find((section) => section.key === key)?.rows.length ?? 0;
  const stats = [
    { key: "ongoing", label: "수강 중", value: count("ongoing") },
    { key: "applications", label: "신청 중", value: count("applications") },
    { key: "completed", label: "수료", value: count("completed") },
  ] as const;
  return (
    <Card
      variant="accent"
      style={styles.summaryCard}
      testID="life-study-mine-summary"
    >
      {stats.map((stat, index) => (
        <View
          key={stat.key}
          accessible
          accessibilityLabel={`${stat.label} ${stat.value}개`}
          style={[styles.stat, index > 0 ? styles.statDivider : null]}
          testID={`life-study-mine-summary-${stat.key}`}
        >
          <AppText
            variant="heading"
            weight="bold"
            tone={stat.value > 0 ? "brand" : "muted"}
          >
            {stat.value}
          </AppText>
          <AppText variant="label" tone="muted">
            {stat.label}
          </AppText>
        </View>
      ))}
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
 * 묶음 제목으로 담당임을 알리고, 카드 아래 출석체크 버튼으로 바로 들어간다.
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
        variant="label"
        weight="semibold"
        tone="muted"
        accessibilityRole="header"
        style={styles.kindTitle}
      >
        내가 담당하는 기수
      </AppText>
      {cohorts.map((course) => {
        const key = course.cohortId ?? course.id;
        const cohort = cohortLabel(course.cohortNumber);
        return (
          <Card
            key={key}
            onPress={() =>
              router.push(
                `/life-study/${course.id}?cohortId=${course.cohortId ?? ""}`,
              )
            }
            style={styles.courseCard}
            testID={`life-study-managed-${key}`}
          >
            <CohortTitle cohort={cohort} title={course.title} />
            <StatBoxes
              testID={`life-study-managed-${key}-stats`}
              items={[
                scheduleBox(course),
                course.enrolledCount != null
                  ? {
                      key: "people",
                      value: `${course.enrolledCount}명 신청`,
                      sub:
                        course.capacity != null
                          ? `정원 ${course.capacity}명`
                          : undefined,
                    }
                  : undefined,
              ]}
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
}: {
  query: ReturnType<typeof useMyLifeStudies>;
  managed: readonly LifeStudyOverviewCourse[];
}) {
  if (query.isPending) {
    return (
      <ListSkeleton rows={3} thumbnail={false} testID="life-study-skeleton" />
    );
  }
  if (query.isError) {
    return (
      <ErrorState
        message="수강 내역을 불러오지 못했어요. 다시 시도해주세요."
        error={query.error}
        onRetry={() => void query.refetch()}
      />
    );
  }
  const sections = buildMyLifeStudySections(query.data);
  if (sections.length === 0 && managed.length === 0) {
    return (
      <Empty
        icon="book-open-page-variant-outline"
        title="수강 중인 과정이 없어요"
        description="신청 가능한 과정을 둘러보세요"
        testID="life-study-mine-empty"
      />
    );
  }
  return (
    <FadeInList testID="life-study-mine-list">
      {sections.length > 0 ? <MySummaryCard sections={sections} /> : null}
      <ManagedCohorts cohorts={managed} />
      {sections.map((section) => (
        <View
          key={section.key}
          style={styles.kindSection}
          testID={`life-study-mine-section-${section.key}`}
        >
          <AppText
            variant="label"
            weight="semibold"
            tone="muted"
            accessibilityRole="header"
            style={styles.kindTitle}
          >
            {section.title}
          </AppText>
          {section.rows.map((row) => (
            <MyCourseLink key={row.key} row={row} section={section.key} />
          ))}
        </View>
      ))}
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
  historyLink: {
    minHeight: theme.layout.touchTarget,
    marginVertical: -theme.spacing[2],
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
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
  courseFooter: {
    marginTop: theme.spacing[1],
  },
  cardAction: {
    marginTop: theme.spacing[3],
  },
  mineCard: {
    marginHorizontal: theme.layout.screenX,
  },
  summaryCard: {
    flexDirection: "row",
    marginHorizontal: theme.layout.screenX,
    paddingVertical: theme.spacing[4],
  },
  stat: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  statDivider: {
    borderLeftWidth: 1,
    borderLeftColor: theme.colors.border,
  },
});
