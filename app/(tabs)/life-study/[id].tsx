import { BlurTargetView } from "expo-blur";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useRouteBase } from "../../../src/lib/routeBase";
import { useEffect, useState, useRef } from "react";
import { RefreshControl, View } from "react-native";
import { Screen } from "../../../src/components/layout/Screen";
import { InfoCell } from "../../../src/components/life-study/detail/LifeStudyDetailParts";
import {
  findOpenCohort,
  openCohortKey,
} from "../../../src/lib/lifeStudyCohort";
import {
  lifeStudyStatusLabel,
  routeId,
} from "../../../src/components/life-study/detail/lifeStudyDetailData";
import { styles } from "../../../src/components/life-study/detail/lifeStudyDetailStyles";
import { MyCourseCard } from "../../../src/components/life-study/MyCourseCard";
import {
  buildMyLifeStudySections,
  courseKindLabel,
  courseScheduleLabel,
  formatMonthDay,
  formatPeriod,
  joinParts,
  lessonTitle,
  seatsLeft,
} from "../../../src/components/life-study/lifeStudyFormat";
import { InfoBox } from "@/components/ui/info-box";
import { overviewCourseFromCohort } from "../../../src/services/lifeStudyMapper";
import {
  AppText,
  Badge,
  Button,
  Card,
  Empty,
  ErrorState,
  FloatingBottomBar,
  Skeleton,
  Toast,
  GlassTopBar,
  useGlassTopBarScroll,
} from "../../../src/components/ui";
import {
  useLifeStudyCohortDetail,
  useLifeStudyCourseLessons,
  useLifeStudyOverview,
  useManagedLifeStudyCohorts,
  useMyLifeStudies,
} from "../../../src/hooks/useLifeStudyCourses";
import { PageScrollView } from "../../../src/components/ui/no-scroll-edge";
import { theme } from "../../../src/constants/theme";
import {
  useAndroidBottomInset,
  withBottomInset,
} from "../../../src/hooks/useAndroidBottomInset";
import { usePullRefresh } from "../../../src/hooks/usePullRefresh";

const TOAST_MS = 2400;
/** 커리큘럼은 처음에 3주까지만 보이고 나머지는 "전체 보기" 로 편다. */
const LESSON_PREVIEW_COUNT = 3;
/** 내 수강 카드 맨 위 글. 과정 이름은 화면 제목에 이미 있다. */
const MINE_TITLE = {
  ongoing: "수강 중이에요",
  applications: "수강 신청했어요",
  completed: "수료했어요",
} as const;
const MINE_BADGE = {
  ongoing: "수강 중",
  applications: "신청 중",
  completed: "수료",
} as const;

function LiveLifeStudyDetail({
  id,
  cohortIdParam,
  justApplied,
}: {
  id: string;
  cohortIdParam?: string;
  justApplied: boolean;
}) {
  const router = useRouter();
  // 마이페이지 수강 내역에서 열면 신청·출석도 마이페이지 스택에 쌓는다
  const routeBase = useRouteBase();
  const overview = useLifeStudyOverview();
  // 요청한 기수가 없으면 같은 과정의 열린 기수를 보여 준다. 다른 과정과 번호를 섞어 찾지 않는다.
  const openCohort =
    findOpenCohort(overview.data?.openCourses, { cohortId: cohortIdParam }) ??
    findOpenCohort(overview.data?.openCourses, { courseId: id });
  const catalogCourse = overview.data?.courses.find((item) => item.id === id);
  const activeCohortId =
    cohortIdParam || (openCohort ? openCohortKey(openCohort) : undefined);
  const cohortDetailQuery = useLifeStudyCohortDetail(activeCohortId);
  const cohortDetail = cohortDetailQuery.data;
  // 신청 기간이 끝난 기수(담당 기수 등)는 기수 상세로 정보를 채운다. 수료 상태는 과정 목록 것을 쓴다.
  const cohortCourse =
    !openCohort && cohortDetail && String(cohortDetail.lifeStudyId) === id
      ? {
          ...overviewCourseFromCohort(cohortDetail),
          status: catalogCourse?.status,
        }
      : undefined;
  // 기수 ID 로 들어왔는데 기수 상세를 아직 받는 중이면, 과정 정보만으로 반쯤 그리지 않고 로딩을 보인다
  const waitingCohort =
    Boolean(cohortIdParam) && !openCohort && cohortDetailQuery.isPending;
  const course = waitingCohort
    ? undefined
    : (openCohort ?? cohortCourse ?? catalogCourse);
  const isAlreadyApplied = Boolean(cohortDetail?.applied);
  // 내가 듣는(신청한·수료한) 기수면 신청 안내 대신 내 수강 정보를 보인다.
  // 기수 ID 가 없으면 같은 과정의 수강 중·신청 중 기수를 찾는다(수료는 다시 들을 수 있어 넘긴다).
  const myLifeStudies = useMyLifeStudies();
  const mine = (() => {
    const sections = buildMyLifeStudySections(myLifeStudies.data);
    for (const section of sections) {
      // 보고 있는 기수(요청한 기수 또는 모집 중 기수)가 있으면 그 기수만 맞춘다.
      // 같은 과정의 다른 기수(11기 수강 중일 때 12기 모집)를 섞어 신청 버튼을 숨기지 않게 한다.
      const row = section.rows.find((item) =>
        activeCohortId
          ? item.cohortId === activeCohortId
          : section.key !== "completed" && item.courseId === id,
      );
      if (row) return { row, section: section.key };
    }
    return undefined;
  })();
  // 내가 맡은(담당) 기수인지. 담당 기수 목록에 보고 있는 기수가 있으면 맞다.
  const managedCohorts = useManagedLifeStudyCohorts();
  const isManagedCohort = Boolean(
    activeCohortId &&
    managedCohorts.data?.some((item) => item.cohortId === activeCohortId),
  );
  // 수강 중·수료한 기수, 내가 맡은 기수에는 신청 버튼을 두지 않는다.
  // 담당 목록을 받는 중에는 숨겨 담당 팀장에게 신청 버튼이 잠깐 보이지 않게 한다(실패하면 보인다).
  const showApplyBar =
    Boolean(openCohort) &&
    !managedCohorts.isPending &&
    !isManagedCohort &&
    mine?.section !== "ongoing" &&
    mine?.section !== "completed";
  const canManageAttendance = Boolean(
    activeCohortId && cohortDetail?.canManageAttendance,
  );
  // 출석을 맡은 기수면 아래 버튼 자리에 신청 대신 출석체크를 둔다
  const showAttendanceBar = Boolean(course) && canManageAttendance;
  const hasBottomBar =
    showAttendanceBar || (Boolean(openCohort) && showApplyBar);
  // 커리큘럼은 과정 단위 API 로 받는다. 모집 중인 기수가 없어도 보인다.
  const courseLessonsQuery = useLifeStudyCourseLessons(course?.id);
  const lessons = courseLessonsQuery.data ?? cohortDetail?.lessons ?? [];
  const [showAllLessons, setShowAllLessons] = useState(false);
  const visibleLessons = showAllLessons
    ? lessons
    : lessons.slice(0, LESSON_PREVIEW_COUNT);
  const hiddenLessonCount = lessons.length - visibleLessons.length;

  // 신청을 마치고 돌아오면 토스트를 잠깐 보이고 표시를 지운다
  useEffect(() => {
    if (!justApplied) return;
    const timer = setTimeout(
      () => router.setParams({ applied: undefined }),
      TOAST_MS,
    );
    return () => clearTimeout(timer);
  }, [justApplied, router]);

  // 강사·팀장은 칸을 나눠 보인다. 같은 사람이어도 역할이 달라 둘 다 적는다.
  const instructor = course?.instructorName ?? "";
  const teamLeader = course?.teamLeaderName ?? "";
  // 보고 있는 기수 번호(기수 상세 → 열린 기수 → 과정 순). 과정만 보면 없다.
  const cohortNumber =
    cohortDetail?.cohortNumber ?? course?.cohortNumber ?? undefined;
  // 주 수는 제목 아래 회색 줄에 있어 일정 칸에는 개강일·요일만
  const schedule = course ? courseScheduleLabel(course) : "";
  const period = formatPeriod(openCohort?.applicationPeriod);
  const headerMeta = joinParts([
    cohortNumber != null ? `${cohortNumber}기` : undefined,
    course && course.weekCount > 0 ? `${course.weekCount}주` : undefined,
  ]);
  // 신청 기간·마감은 요약 카드의 "마감" 칸에 둔다. 안내 상자는 대상·조건만.
  const notice = course
    ? joinParts([
        course.target ? `대상 ${course.target}` : undefined,
        course.eligibility ? `조건 ${course.eligibility}` : undefined,
      ])
    : "";
  const deadline = formatMonthDay(openCohort?.applicationEndDate);
  const seats = openCohort ? seatsLeft(openCohort) : undefined;
  const blurTarget = useRef<View | null>(null);
  const glass = useGlassTopBarScroll();
  const androidBottomInset = useAndroidBottomInset();
  const refresh = () =>
    Promise.all([
      overview.refetch(),
      activeCohortId ? cohortDetailQuery.refetch() : undefined,
      course?.id ? courseLessonsQuery.refetch() : undefined,
      myLifeStudies.refetch(),
    ]);
  const pull = usePullRefresh(refresh);
  const openAttendance = () =>
    router.push({
      pathname: `${routeBase}/life-study/attendance`,
      params: {
        cohortId: activeCohortId,
        title: course
          ? joinParts([
              course.title,
              cohortNumber != null ? `${cohortNumber}기` : undefined,
            ])
          : undefined,
      },
    });

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        <BlurTargetView ref={blurTarget} style={styles.root}>
          <PageScrollView
            {...glass.scrollProps}
            contentContainerStyle={[
              withBottomInset(
                [styles.body, !hasBottomBar ? styles.bodyNoBottomBar : null],
                androidBottomInset,
              ),
              glass.contentStyle,
            ]}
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
            {overview.isPending || waitingCohort ? (
              <View style={styles.skeleton} testID="life-study-detail-skeleton">
                <Skeleton width={120} height={24} />
                <Skeleton width="70%" height={30} />
                <Skeleton width="100%" height={20} />
                <Skeleton width="100%" height={180} />
              </View>
            ) : null}
            {overview.isError ? (
              <ErrorState
                message="과정을 불러오지 못했어요. 다시 시도해주세요."
                onRetry={() => void overview.refetch()}
              />
            ) : null}
            {overview.isSuccess && !waitingCohort && !course ? (
              <Empty
                icon="book-open-page-variant-outline"
                title="등록된 삶공부 과정이 없어요"
                description="과정 정보를 찾을 수 없어요."
              />
            ) : null}
            {course ? (
              <View style={styles.content}>
                <View style={styles.badgeRow}>
                  <Badge
                    tone={
                      mine?.section === "ongoing"
                        ? "info"
                        : openCohort && !mine
                          ? "success"
                          : "neutral"
                    }
                  >
                    {mine
                      ? MINE_BADGE[mine.section]
                      : openCohort
                        ? "신청 가능"
                        : lifeStudyStatusLabel[course.status ?? "pending"]}
                  </Badge>
                  <Badge tone="neutral">{courseKindLabel(course.kind)}</Badge>
                </View>
                <AppText variant="title">{course.title || "이름 없음"}</AppText>
                {/* 카드와 같은 규칙: 제목은 과정명, 회색 줄에 기수 · 주 수 */}
                {headerMeta ? (
                  <AppText
                    variant="label"
                    tone="muted"
                    testID="life-study-detail-meta"
                  >
                    {headerMeta}
                  </AppText>
                ) : null}
                {course.summary ? (
                  <AppText variant="body" style={styles.desc}>
                    {course.summary}
                  </AppText>
                ) : null}

                {mine ? (
                  <MyCourseCard
                    row={mine.row}
                    section={mine.section}
                    title={MINE_TITLE[mine.section]}
                    style={styles.infoCard}
                    testID="life-study-detail-mine"
                  />
                ) : null}

                <Card variant="view" style={styles.infoCard}>
                  <View style={styles.infoGrid} testID="life-study-detail-info">
                    {instructor ? (
                      <InfoCell label="강사" value={instructor} />
                    ) : null}
                    {teamLeader ? (
                      <InfoCell label="팀장" value={teamLeader} />
                    ) : null}
                    {schedule ? (
                      <InfoCell label="일정" value={schedule} />
                    ) : null}
                    {course.capacity != null ? (
                      <InfoCell
                        label="정원"
                        value={
                          <View>
                            <AppText variant="body" weight="semibold">
                              <AppText
                                variant="body"
                                weight="semibold"
                                tone="brand"
                              >
                                {course.enrolledCount ?? 0}
                              </AppText>{" "}
                              / {course.capacity}명
                            </AppText>
                            {seats != null && !isAlreadyApplied && !mine ? (
                              <AppText variant="label" tone="muted">
                                {seats}자리 남음
                              </AppText>
                            ) : null}
                          </View>
                        }
                      />
                    ) : null}
                    {deadline ? (
                      <InfoCell
                        label="마감"
                        testID="life-study-detail-deadline"
                        value={
                          <View>
                            <AppText variant="body" weight="semibold">
                              {deadline}까지
                            </AppText>
                            {period ? (
                              <AppText variant="label" tone="muted">
                                {period}
                              </AppText>
                            ) : null}
                          </View>
                        }
                      />
                    ) : null}
                    {course.studyPlace ? (
                      <InfoCell label="장소" value={course.studyPlace} />
                    ) : null}
                    {course.bookName ? (
                      <InfoCell label="교재" value={course.bookName} />
                    ) : null}
                  </View>
                </Card>

                {/* 진행 중 기수(담당 기수 등)로 들어왔으면 "모집 중인 기수가 없어요" 대신 안내만 */}
                {openCohort || cohortCourse ? (
                  notice ? (
                    <InfoBox description={notice} style={styles.notice} />
                  ) : null
                ) : (
                  <InfoBox
                    title="지금 모집 중인 기수가 없어요"
                    description={
                      notice ||
                      "다음 기수 개강 일정과 모집 기간이 정해지면 알려 드릴게요."
                    }
                    style={styles.notice}
                  />
                )}

                <View
                  style={[
                    styles.curriculumHead,
                    lessons.length === 0 ? styles.sectionFill : null,
                  ]}
                >
                  <View style={styles.curriculumTitleRow}>
                    <AppText variant="body" weight="bold">
                      커리큘럼
                    </AppText>
                    {lessons.length > 0 ? (
                      <AppText
                        variant="caption"
                        tone="muted"
                        style={styles.push}
                      >
                        {lessons.length}주
                      </AppText>
                    ) : null}
                  </View>
                  {lessons.length > 0 ? (
                    <View testID="life-study-curriculum">
                      {visibleLessons.map((lesson, index) => (
                        <View
                          key={lesson.id}
                          style={[
                            styles.lessonRow,
                            index < visibleLessons.length - 1
                              ? styles.rowBorder
                              : null,
                          ]}
                        >
                          <AppText
                            variant="label"
                            weight="semibold"
                            tone="brand"
                            style={styles.lessonWeek}
                          >
                            {lesson.orderNum}주차
                          </AppText>
                          <AppText variant="body" style={styles.lessonName}>
                            {lessonTitle(lesson.lessonName)}
                          </AppText>
                        </View>
                      ))}
                      {lessons.length > LESSON_PREVIEW_COUNT ? (
                        <View style={styles.lessonToggle}>
                          <Button
                            variant="text"
                            onPress={() => setShowAllLessons((value) => !value)}
                            testID="life-study-curriculum-toggle"
                          >
                            {showAllLessons
                              ? "접기"
                              : `전체 보기 (${hiddenLessonCount}주 더)`}
                          </Button>
                        </View>
                      ) : null}
                    </View>
                  ) : courseLessonsQuery.isError ? (
                    <ErrorState
                      size="section"
                      error={courseLessonsQuery.error}
                      onRetry={() => void courseLessonsQuery.refetch()}
                      testID="life-study-curriculum-error"
                    />
                  ) : (
                    <Empty
                      size="section"
                      title="등록된 커리큘럼이 없어요"
                      testID="life-study-curriculum-empty"
                    />
                  )}
                </View>
              </View>
            ) : null}
          </PageScrollView>
        </BlurTargetView>
        <GlassTopBar
          title="삶공부"
          back
          onBack={() => router.back()}
          blurTarget={blurTarget}
        />

        {/* 출석을 맡은 사람(담당 팀장)은 신청 대신 아래 버튼으로 출석체크만 한다 */}
        {showAttendanceBar ? (
          <FloatingBottomBar>
            <Button
              size="lg"
              icon="check"
              onPress={openAttendance}
              testID="life-study-detail-attendance"
            >
              출석체크
            </Button>
          </FloatingBottomBar>
        ) : openCohort && showApplyBar ? (
          <FloatingBottomBar>
            <Button
              size="lg"
              disabled={isAlreadyApplied}
              testID="life-study-detail-bottom-bar"
              onPress={() => {
                if (isAlreadyApplied) return;
                router.push({
                  pathname: `${routeBase}/life-study/apply`,
                  params: {
                    cohortId: activeCohortId ?? openCohortKey(openCohort),
                    courseId: openCohort.id,
                    courseTitle: openCohort.title,
                  },
                });
              }}
            >
              {isAlreadyApplied
                ? "이미 수강 신청한 과정이에요"
                : "수강 신청하기"}
            </Button>
          </FloatingBottomBar>
        ) : null}
        <Toast
          message={justApplied ? "수강 신청했어요" : undefined}
          offset={hasBottomBar ? 140 : 28}
        />
      </View>
    </Screen>
  );
}

export default function LifeStudyDetailScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    cohortId?: string;
    applied?: string;
  }>();
  const id = routeId(params.id);
  const cohortIdParam = routeId(params.cohortId);
  // id 가 없으면 찾는 과정이 없으므로 "과정 정보를 찾을 수 없어요" 빈 상태가 보인다
  return (
    <LiveLifeStudyDetail
      id={id ?? ""}
      cohortIdParam={cohortIdParam}
      justApplied={routeId(params.applied) === "1"}
    />
  );
}
