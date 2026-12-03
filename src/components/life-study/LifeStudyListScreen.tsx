import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import {
  useLifeStudyOverview,
  useManagedLifeStudyCohorts,
  useMyLifeStudies,
} from "../../hooks/useLifeStudyCourses";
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
  courseDeadlineLine,
  courseScheduleLabel,
  groupCoursesByKind,
  joinParts,
} from "./lifeStudyFormat";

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
      contentContainerStyle={styles.body}
    >
      {segment === "mine" ? (
        <MyCourses query={mine} managed={managed.data ?? []} />
      ) : overview.isPending ? (
        <ListSkeleton rows={4} thumbnail={false} testID="life-study-skeleton" />
      ) : overview.isError || !overview.data ? (
        <ErrorState
          message="삶공부 정보를 다시 불러와주세요."
          onRetry={() => void overview.refetch()}
        />
      ) : (
        <CourseList data={overview.data} segment={segment} />
      )}
    </StickyHeaderScreen>
  );
}

function CourseList({
  data,
  segment,
}: {
  data: LifeStudyOverview;
  segment: Exclude<LifeStudySegment, "mine">;
}) {
  const courses = segment === "open" ? data.openCourses : data.courses;
  const sections = groupCoursesByKind(courses);

  return (
    <View style={styles.fill}>
      {data.path.totalRequired > 0 ? <PathCard path={data.path} /> : null}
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
        <MotionPressable
          accessibilityRole="link"
          onPress={() => router.push("/mypage/life-study-history")}
          style={styles.historyLink}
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

/** 과정 누르기 카드(썸네일 없음): 이름 → 주 수·강사 → 마감·남은 자리(신청 가능) 또는 수료 여부. */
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
  const meta = joinParts([
    course.weekCount > 0 ? `${course.weekCount}주` : undefined,
    course.instructorName,
  ]);
  const footer = open
    ? courseDeadlineLine(course)
    : completed
      ? "수료했어요"
      : course.cohortId
        ? "지금 신청할 수 있어요"
        : undefined;

  return (
    <Card
      variant="press"
      onPress={() => router.push(href)}
      style={styles.courseCard}
      testID={`life-study-row-${open ? (course.cohortId ?? course.id) : course.id}`}
    >
      <AppText
        variant="body"
        weight="semibold"
        tone={completed ? "muted" : "primary"}
        numberOfLines={2}
      >
        {course.title}
      </AppText>
      {meta ? (
        <AppText variant="label" tone="muted" numberOfLines={1}>
          {meta}
        </AppText>
      ) : null}
      {footer ? (
        <AppText
          variant="label"
          weight={open ? "semibold" : undefined}
          tone={completed ? "success" : "primary"}
          style={styles.courseFooter}
        >
          {footer}
        </AppText>
      ) : null}
    </Card>
  );
}

/**
 * 담당 기수(내가 팀장인 진행 중 기수). 없으면 아무것도 그리지 않는다.
 * 줄을 누르면 기수 상세로 가고, 상세의 정원 줄 오른쪽에서 출석체크로 들어간다.
 */
function ManagedCohorts({
  cohorts,
}: {
  cohorts: readonly LifeStudyOverviewCourse[];
}) {
  if (cohorts.length === 0) return null;
  return (
    <View style={styles.mineSection} testID="life-study-managed-list">
      <AppText variant="label" weight="semibold" style={styles.mineTitle}>
        담당 기수{" "}
        <AppText variant="label" weight="semibold" tone="brand">
          {cohorts.length}
        </AppText>
      </AppText>
      {cohorts.map((course) => (
        <MotionPressable
          key={course.cohortId ?? course.id}
          accessibilityRole="button"
          onPress={() =>
            router.push(
              `/life-study/${course.id}?cohortId=${course.cohortId ?? ""}`,
            )
          }
          style={styles.row}
          testID={`life-study-managed-${course.cohortId ?? course.id}`}
        >
          <AppText variant="body" weight="semibold" numberOfLines={2}>
            {joinParts([
              course.title,
              course.cohortNumber != null
                ? `${course.cohortNumber}기`
                : undefined,
            ])}
          </AppText>
          <AppText variant="label" tone="muted" numberOfLines={1}>
            {joinParts([
              courseScheduleLabel(course),
              course.enrolledCount != null
                ? `수강생 ${course.enrolledCount}명`
                : undefined,
            ])}
          </AppText>
        </MotionPressable>
      ))}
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
        message="수강 내역을 다시 불러와주세요."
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
    <View testID="life-study-mine-list">
      <ManagedCohorts cohorts={managed} />
      {sections.map((section) => (
        <View key={section.key} style={styles.mineSection}>
          <AppText variant="label" weight="semibold" style={styles.mineTitle}>
            {section.title}{" "}
            <AppText variant="label" weight="semibold" tone="brand">
              {section.rows.length}
            </AppText>
          </AppText>
          {section.rows.map((row) => (
            <MotionPressable
              key={row.key}
              accessibilityRole="button"
              disabled={!row.courseId}
              onPress={() =>
                row.courseId
                  ? router.push(
                      row.cohortId
                        ? `/life-study/${row.courseId}?cohortId=${row.cohortId}`
                        : `/life-study/${row.courseId}`,
                    )
                  : undefined
              }
              style={styles.row}
              testID={`life-study-mine-${row.key}`}
            >
              <AppText variant="body" weight="semibold" numberOfLines={2}>
                {row.name}
              </AppText>
              {row.meta ? (
                <AppText variant="label" tone="muted" numberOfLines={1}>
                  {row.meta}
                </AppText>
              ) : null}
            </MotionPressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    flexGrow: 1,
    paddingBottom: theme.spacing[8],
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
  row: {
    gap: 2,
    marginHorizontal: theme.layout.screenX,
    paddingVertical: theme.spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  mineSection: {
    marginBottom: theme.spacing[4],
  },
  mineTitle: {
    marginHorizontal: theme.layout.screenX,
    marginTop: theme.spacing[2],
  },
});
