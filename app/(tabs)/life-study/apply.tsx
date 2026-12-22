import { BlurTargetView } from "expo-blur";
import { AppText } from "@/components/ui/app-text";
import { Checkbox } from "@/components/ui/checkbox";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useRouteBase } from "../../../src/lib/routeBase";
import { useState, useRef } from "react";
import { Alert, type ScrollView, StyleSheet, View } from "react-native";
import { Screen } from "../../../src/components/layout/Screen";
import {
  formatMonthDay,
  formatPeriod,
  joinParts,
} from "../../../src/components/life-study/lifeStudyFormat";
import {
  Card,
  Empty,
  ErrorState,
  FloatingBottomBar,
  GlassTopBar,
  useGlassTopBarScroll,
} from "../../../src/components/ui";
import { lifeStudyApiErrorMessages } from "../../../src/constants/apiErrorMessages";
import { theme } from "../../../src/constants/theme";
import {
  useAndroidBottomInset,
  withBottomInset,
} from "../../../src/hooks/useAndroidBottomInset";
import {
  useApplyLifeStudyCohort,
  useLifeStudyOverview,
} from "../../../src/hooks/useLifeStudyCourses";
import { useMemberMe } from "../../../src/hooks/useMember";
import { getApiErrorMessage } from "../../../src/lib/apiErrorMessage";
import { useScaleHeightForFont } from "../../../src/lib/fontScale";
import { isQueryFailed, isQueryOffline } from "../../../src/lib/queryState";
import {
  findOpenCohort,
  openCohortKey,
} from "../../../src/lib/lifeStudyCohort";
import { PageScrollView } from "../../../src/components/ui/no-scroll-edge";

export default function LifeStudyApplyScreenRoute() {
  const router = useRouter();
  const routeBase = useRouteBase();
  const params = useLocalSearchParams<{
    cohortId?: string;
    courseId?: string;
    courseTitle?: string;
  }>();
  const memberQuery = useMemberMe();
  const scaleForFont = useScaleHeightForFont();
  const member = memberQuery.data;
  const isMemberWaiting =
    memberQuery.isPending || memberQuery.isPlaceholderData;
  const overviewQuery = useLifeStudyOverview();
  const { data: overview, isPending } = overviewQuery;

  const hasRequestedCourse = Boolean(params.cohortId || params.courseId);
  // 요청한 기수가 신청 가능 목록에 없으면 다른 기수로 대신 신청하지 않는다.
  const openCohort = hasRequestedCourse
    ? findOpenCohort(overview?.openCourses, {
        cohortId: params.cohortId,
        courseId: params.courseId,
      })
    : overview?.openCourses[0];
  const cohortId = openCohort ? openCohortKey(openCohort) : "";
  const courseTitle = openCohort?.title || params.courseTitle || "삶공부 과정";
  const weekCount = openCohort?.weekCount ?? 0;
  const startDate = formatMonthDay(openCohort?.lifeStudyDate);
  const courseMeta = joinParts([
    openCohort?.cohortNumber != null ? `${openCohort.cohortNumber}기` : null,
    startDate ? `${startDate} 개강` : null,
    weekCount > 0 ? `${weekCount}주` : null,
  ]);
  const period = formatPeriod(openCohort?.applicationPeriod);
  const capacity =
    openCohort?.capacity != null
      ? `${openCohort.enrolledCount ?? 0} / ${openCohort.capacity}명`
      : undefined;
  // 못 받은 것과 정말 없는 것을 나눠 알린다.
  const isLoadFailed =
    !openCohort &&
    (isQueryOffline(overviewQuery) ||
      isQueryFailed(overviewQuery) ||
      Boolean(overview?.openCoursesFailed));
  const hasNoOpenCourse = !isPending && !openCohort;

  // 회원 정보를 못 받았으면 가짜 값 대신 그대로 알린다.
  // 로그인 직후의 회원 정보는 전화번호가 없는 자리 표시다. 진짜 정보가 올 때까지 받는 중으로 본다.
  const memberFallback = isMemberWaiting
    ? "불러오는 중이에요"
    : "불러오지 못했어요";
  const memberName = member ? member.name : memberFallback;
  const memberPhone =
    member && !isMemberWaiting
      ? member.phone || "등록된 전화번호 없음"
      : memberFallback;
  // 신청서 한 장의 라벨-값 줄. 값이 없는 줄은 뺀다.
  const summaryRows = [
    { label: "신청 기간", value: period },
    { label: "정원", value: capacity },
    { label: "조건", value: openCohort?.eligibility },
    { label: "신청자", value: memberName },
    { label: "연락처", value: memberPhone },
  ].filter((row): row is { label: string; value: string } =>
    Boolean(row.value),
  );
  const promiseDetail = `${weekCount > 0 ? `${weekCount}주 과정 중 ` : ""}80% 이상 출석하며, 매주 묵상 과제를 성실히 수행하겠습니다.`;

  const [promiseAgreed, setPromiseAgreed] = useState(false);
  /** 약속에 체크하지 않고 신청을 눌렀다. */
  const [promiseMissing, setPromiseMissing] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const applyMutation = useApplyLifeStudyCohort();
  const blurTarget = useRef<View | null>(null);
  const glass = useGlassTopBarScroll({ contentPaddingTop: theme.spacing[1] });
  const androidBottomInset = useAndroidBottomInset();

  const handleSubmit = async () => {
    setFormError(null);
    if (!cohortId) {
      setFormError("지금 신청 가능한 삶공부 기수가 없어요.");
      return;
    }
    if (!promiseAgreed) {
      // 버튼은 늘 눌리고, 빠진 것이 있으면 약속 칸으로 데려가 이유를 적는다.
      setPromiseMissing(true);
      scrollRef.current?.scrollToEnd({ animated: true });
      return;
    }

    try {
      await applyMutation.mutateAsync({
        cohortId,
        // 생년·신앙연차·소속부서는 서버에서 선택 항목이 되어 보내지 않는다
        input: {},
      });
    } catch (err: unknown) {
      const message = getApiErrorMessage(
        err,
        lifeStudyApiErrorMessages,
        "수강 신청하지 못했어요. 신청 기간과 정원을 확인하고 다시 시도해주세요.",
      );
      setFormError(message);
      Alert.alert("수강 신청 실패", message);
      return;
    }
    // 상세로 돌아가 "수강 신청했어요" 토스트를 보인다
    router.dismissTo({
      pathname: `${routeBase}/life-study/[id]`,
      params: {
        id: openCohort?.id ?? params.courseId ?? "",
        cohortId,
        applied: "1",
      },
    });
  };

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        {isLoadFailed ? (
          <View style={[styles.emptyWrap, glass.belowBarStyle]}>
            <ErrorState
              message="삶공부 정보를 불러오지 못했어요. 다시 시도해주세요."
              error={overviewQuery.error}
              onRetry={() => void overviewQuery.refetch()}
              testID="life-study-apply-error"
            />
          </View>
        ) : hasNoOpenCourse ? (
          <View style={[styles.emptyWrap, glass.belowBarStyle]}>
            <Empty
              icon="book-open-page-variant-outline"
              title={
                hasRequestedCourse
                  ? "신청할 수 없는 과정이에요"
                  : "지금 신청 가능한 과정이 없어요"
              }
              description="모집 기간 중인 삶공부 과정만 신청할 수 있어요."
            />
          </View>
        ) : (
          <>
            <BlurTargetView ref={blurTarget} style={styles.root}>
              <PageScrollView
                ref={scrollRef}
                {...glass.scrollProps}
                contentContainerStyle={[
                  withBottomInset(styles.body, androidBottomInset),
                  glass.contentStyle,
                ]}
              >
                <Card
                  variant="view"
                  style={styles.card}
                  testID="life-study-apply-summary"
                >
                  <AppText variant="title">{courseTitle}</AppText>
                  {courseMeta ? (
                    <AppText variant="label" tone="muted">
                      {courseMeta}
                    </AppText>
                  ) : null}
                  <View style={styles.divider} />
                  {summaryRows.map((row) => (
                    <View key={row.label} style={styles.summaryRow}>
                      <AppText
                        variant="label"
                        tone="muted"
                        style={[
                          styles.summaryLabel,
                          { width: scaleForFont(72) },
                        ]}
                      >
                        {row.label}
                      </AppText>
                      <AppText
                        variant="body"
                        weight="semibold"
                        style={styles.summaryValue}
                      >
                        {row.value}
                      </AppText>
                    </View>
                  ))}
                  <AppText variant="label" tone="muted" style={styles.hint}>
                    신청자 정보는 마이페이지 › 프로필 수정에서 바꿀 수 있어요.
                  </AppText>
                </Card>

                {/* 약속 동의는 강조 카드 전체가 누름 칸이다 */}
                <Card variant="accent" style={styles.promiseCard}>
                  <Checkbox
                    checked={promiseAgreed}
                    onChange={(next) => {
                      setPromiseAgreed(next);
                      setPromiseMissing(false);
                      setFormError(null);
                    }}
                    accessibilityLabel={`수강 약속에 동의합니다. ${promiseDetail}`}
                    style={styles.promise}
                    testID="life-study-apply-promise"
                    label={
                      <>
                        <AppText variant="body" weight="semibold">
                          수강 약속에 동의합니다
                        </AppText>
                        <AppText variant="label">{promiseDetail}</AppText>
                      </>
                    }
                  />
                </Card>
                {!promiseAgreed ? (
                  <AppText
                    accessibilityRole={promiseMissing ? "alert" : undefined}
                    variant="label"
                    tone={promiseMissing ? "danger" : "muted"}
                    style={styles.reason}
                    testID="life-study-apply-reason"
                  >
                    {promiseMissing
                      ? "수강 약속에 체크해주세요"
                      : "약속에 체크하면 신청할 수 있어요"}
                  </AppText>
                ) : null}

                {formError ? (
                  <AppText variant="label" weight="semibold" tone="danger">
                    {formError}
                  </AppText>
                ) : null}
              </PageScrollView>
            </BlurTargetView>

            <FloatingBottomBar
              disabled={applyMutation.isPending || !cohortId}
              label="동의하고 신청하기"
              loading={applyMutation.isPending}
              onPress={handleSubmit}
              testID="life-study-apply"
            />
          </>
        )}
        <GlassTopBar
          title="수강 신청"
          back
          onBack={() => router.back()}
          blurTarget={blurTarget}
          testID="life-study-apply-top-bar"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: theme.layout.screenX,
  },
  body: {
    gap: theme.spacing[4],
    paddingHorizontal: theme.layout.screenX,
    paddingBottom: 132,
  },
  card: {
    gap: theme.spacing[1],
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: theme.spacing[3],
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing[3],
    paddingVertical: theme.spacing[1],
  },
  summaryLabel: {
    flexShrink: 0,
    paddingTop: 2,
  },
  summaryValue: {
    flex: 1,
    minWidth: 0,
  },
  hint: {
    marginTop: theme.spacing[2],
  },
  /** 체크 줄이 카드 전체를 덮도록 카드 안쪽 여백을 줄 쪽으로 옮긴다. */
  promiseCard: {
    padding: 0,
  },
  promise: {
    alignItems: "flex-start",
    padding: theme.layout.cardPadding,
  },
  reason: {
    marginTop: -theme.spacing[2],
  },
});
