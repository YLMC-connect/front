import { BlurTargetView } from "expo-blur";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useRouteBase } from "../../../src/lib/routeBase";
import { useEffect, useRef } from "react";
import { RefreshControl, View } from "react-native";
import { Screen } from "../../../src/components/layout/Screen";
import {
  ApplyBarInfo,
  DetailCurriculum,
  DetailHero,
  DetailNotes,
  DetailPeople,
  type DetailBadge,
  type DetailRow,
} from "../../../src/components/life-study/detail/LifeStudyDetailSections";
import {
  findOpenCohort,
  openCohortKey,
} from "../../../src/lib/lifeStudyCohort";
import {
  lifeStudyStatusLabel,
  routeId,
} from "../../../src/components/life-study/detail/lifeStudyDetailData";
import { styles } from "../../../src/components/life-study/detail/lifeStudyDetailStyles";
import {
  buildMyLifeStudySections,
  courseDayLabel,
  courseKindLabel,
  coursePeriodLabel,
  daysUntil,
  formatMonthDay,
  formatPeriod,
  joinParts,
  nextClassInfo,
  seatsLeft,
  weekProgress,
} from "../../../src/components/life-study/lifeStudyFormat";
import { InfoBox } from "@/components/ui/info-box";
import { overviewCourseFromCohort } from "../../../src/services/lifeStudyMapper";
import {
  AppText,
  Button,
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
import { isQueryFailed } from "../../../src/lib/queryState";

const TOAST_MS = 2400;
const MINE_TONE = {
  ongoing: "info",
  applications: "neutral",
  completed: "success",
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
  const period = formatPeriod(openCohort?.applicationPeriod);
  // 화면에는 색 띠 배지로 보이고, 읽기 도구·테스트용으로 기수 · 주 수를 남긴다
  const headerMeta = joinParts([
    cohortNumber != null ? `${cohortNumber}기` : undefined,
    course && course.weekCount > 0 ? `${course.weekCount}주` : undefined,
  ]);
  // 배지의 기수: 보고 있는 기수 번호, 없으면 내 수강 내역의 기수
  const cohort = cohortNumber != null ? `${cohortNumber}기` : mine?.row.cohort;
  const deadline = openCohort?.applicationEndDate;
  const seats = openCohort ? seatsLeft(openCohort) : undefined;
  // 남은 자리는 아직 신청하지 않은 사람에게만
  const showSeats = Boolean(openCohort) && !isAlreadyApplied && !mine;
  // 상태 배지 하나. 기수는 제목 앞에, 마감은 정보 줄에 있어 배지에 다시 쓰지 않는다.
  const heroBadge: DetailBadge = mine
    ? { tone: MINE_TONE[mine.section], label: MINE_BADGE[mine.section] }
    : openCohort
      ? { tone: "success", label: "모집 중" }
      : {
          tone: "neutral",
          label: lifeStudyStatusLabel[course?.status ?? "pending"],
        };
  const heroRows: (DetailRow | undefined)[] = (() => {
    if (!course) return [];
    const next =
      mine?.section === "ongoing"
        ? nextClassInfo(mine.row.nextClass)
        : undefined;
    const weeks =
      mine?.section === "ongoing" ? weekProgress(mine.row.week) : undefined;
    const scheduleText = joinParts([
      courseDayLabel(course),
      course.weekCount > 0 ? `${course.weekCount}주` : undefined,
    ]);
    const enrolled = course.enrolledCount ?? 0;
    const deadlineDays = daysUntil(deadline);
    return [
      next
        ? {
            key: "next",
            icon: "calendar",
            text: next.label,
            sub:
              weeks && weeks.current < weeks.total
                ? `${weeks.current + 1}주차`
                : undefined,
            right: next.dday,
            rightTone: "brand",
            highlight: true,
          }
        : undefined,
      scheduleText || coursePeriodLabel(course)
        ? {
            key: "schedule",
            icon: "schedule",
            text: scheduleText || (coursePeriodLabel(course) ?? ""),
            right: scheduleText ? coursePeriodLabel(course) : undefined,
            rightTone: "muted",
          }
        : undefined,
      // 자리: 수강생에게는 보이지 않는다. 같은 숫자가 두 번 나오지 않게 신청자가 없으면 정원만.
      course.capacity != null && !mine
        ? showSeats && seats != null
          ? enrolled > 0
            ? {
                key: "seats",
                icon: "account-multiple",
                text: `${seats}자리 남음`,
                right: `정원 ${course.capacity}명`,
                rightTone: "muted",
              }
            : {
                key: "seats",
                icon: "account-multiple",
                text: `정원 ${course.capacity}명`,
                right: "아직 신청 전",
                rightTone: "muted",
              }
          : {
              key: "seats",
              icon: "account-multiple",
              text: `${enrolled} / ${course.capacity}명 신청`,
            }
        : undefined,
      openCohort && !mine && deadlineDays != null && deadlineDays >= 0
        ? {
            key: "deadline",
            icon: "notifications",
            text: `${formatMonthDay(deadline)} 신청 마감`,
            right: deadlineDays === 0 ? "오늘" : `D-${deadlineDays}`,
            rightTone: "warning",
          }
        : undefined,
    ];
  })();
  const currentWeek =
    mine?.section === "ongoing"
      ? weekProgress(mine.row.week)?.current
      : undefined;
  const mineLine =
    mine?.section === "applications"
      ? joinParts(["수강 신청했어요", mine.row.start, mine.row.note])
      : mine?.section === "completed"
        ? joinParts([
            mine.row.completedAt
              ? `${mine.row.completedAt} 수료`
              : "수료했어요",
            mine.row.attendance,
          ])
        : undefined;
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
            {isQueryFailed(overview) ? (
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
                <DetailHero
                  badge={heroBadge}
                  cohort={cohort}
                  title={course.title || "이름 없음"}
                  sub={joinParts([
                    course.summary,
                    courseKindLabel(course.kind),
                  ])}
                  mine={mine}
                  rows={heroRows}
                />
                {headerMeta ? (
                  <AppText
                    variant="caption"
                    tone="muted"
                    style={styles.metaHidden}
                    testID="life-study-detail-meta"
                  >
                    {headerMeta}
                  </AppText>
                ) : null}
                {mine && mine.section !== "ongoing" && mineLine ? (
                  <InfoBox
                    description={mineLine}
                    style={styles.mineNote}
                    testID="life-study-detail-mine"
                  />
                ) : null}
                <DetailPeople instructor={instructor} teamLeader={teamLeader} />
                {/* 진행 중 기수(담당 기수 등)로 들어왔으면 "모집 중인 기수가 없어요" 대신 안내만 */}
                {openCohort || cohortCourse ? null : overview.data
                    ?.openCoursesFailed ? (
                  <ErrorState
                    size="section"
                    onRetry={() => void overview.refetch()}
                    style={styles.notice}
                    testID="life-study-detail-open-error"
                  />
                ) : (
                  <InfoBox
                    title="지금 모집 중인 기수가 없어요"
                    description="다음 기수 개강 일정과 모집 기간이 정해지면 알려 드릴게요."
                    style={styles.notice}
                  />
                )}
                <DetailNotes
                  notes={[
                    course.studyPlace
                      ? { key: "place", icon: "place", text: course.studyPlace }
                      : undefined,
                    course.bookName
                      ? {
                          key: "book",
                          icon: "menu-book",
                          text: course.bookName,
                        }
                      : undefined,
                    course.target
                      ? {
                          key: "target",
                          icon: "groups",
                          text: `대상 ${course.target}`,
                        }
                      : undefined,
                    course.eligibility
                      ? {
                          key: "eligibility",
                          icon: "verified-user",
                          text: `조건 ${course.eligibility}`,
                        }
                      : undefined,
                    period
                      ? {
                          key: "period",
                          icon: "schedule",
                          text: `신청 기간 ${period}`,
                        }
                      : undefined,
                  ]}
                />
                <View style={lessons.length === 0 ? styles.sectionFill : null}>
                  <DetailCurriculum
                    lessons={lessons}
                    currentWeek={currentWeek}
                    isError={courseLessonsQuery.isError}
                    error={courseLessonsQuery.error}
                    onRetry={() => void courseLessonsQuery.refetch()}
                  />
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
            <View style={styles.applyBar}>
              {!isAlreadyApplied ? (
                <ApplyBarInfo deadline={deadline} seats={seats} />
              ) : null}
              <View style={styles.applyButton}>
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
              </View>
            </View>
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
