import { alertApiError } from "../../../src/lib/alertApiError";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { Screen } from "../../../src/components/layout/Screen";
import { routeId } from "../../../src/components/life-study/detail/lifeStudyDetailData";
import { formatMonthDay } from "../../../src/components/life-study/lifeStudyFormat";
import { AppIcon } from "../../../src/components/ui/app-icon";
import {
  AppText,
  Avatar,
  Card,
  Empty,
  ErrorState,
  FilterChips,
  ListSkeleton,
  MotionPressable,
  GlassTopBar,
  useGlassTopBarScroll,
} from "../../../src/components/ui";
import { lifeStudyApiErrorMessages } from "../../../src/constants/apiErrorMessages";
import { theme } from "../../../src/constants/theme";
import {
  useLifeStudyAttendanceRoster,
  useLifeStudyClasses,
  useSetLifeStudyAttendance,
} from "../../../src/hooks/useLifeStudyCourses";
import { getApiErrorMessage } from "../../../src/lib/apiErrorMessage";
import { toDateKey } from "../../../src/lib/calendar";
import {
  attendableClasses,
  attendanceClassLabel,
  defaultAttendanceClass,
  firstRegularClass,
  sortStudentsByName,
} from "../../../src/lib/lifeStudyAttendance";
import type { LifeStudyAttendanceStudentDto } from "../../../src/types/lifeStudyApi";
import { PageScrollView } from "../../../src/components/ui/no-scroll-edge";
import { isQueryFailed } from "../../../src/lib/queryState";

/**
 * 삶공부 출석체크 (팀장·삶공부 담당·관리자).
 * 오늘까지 진행한 정규 수업을 주차 칩으로 고르고, 처음에는 가장 최근 수업을 보인다.
 * 권한·미래 수업·휴강 여부는 서버가 판단한다(LST012·LST013·LST016).
 */
export default function LifeStudyAttendanceScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ cohortId?: string; title?: string }>();
  const cohortId = routeId(params.cohortId);
  const title = routeId(params.title);

  const classesQuery = useLifeStudyClasses(cohortId);
  const today = toDateKey(new Date());
  const classes = classesQuery.data ?? [];
  const attendable = attendableClasses(classes, today);
  const [pickedId, setPickedId] = useState<string>();
  const selected =
    attendable.find((c) => String(c.id) === pickedId) ??
    defaultAttendanceClass(classes, today);
  const selectedId = selected ? String(selected.id) : undefined;
  // 주차 칩이 상단바와 출석부 사이에 고정되어 있어 본문이 상단바 뒤로 지나가지 않는다(상단바만 유리).
  const glass = useGlassTopBarScroll({ floating: false });

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        <View style={[styles.content, glass.belowBarStyle]}>
          {!cohortId ? (
            <View style={styles.noCohort}>
              <Empty
                icon="book-open-page-variant-outline"
                title="기수 정보를 찾을 수 없어요"
                description="삶공부 상세에서 다시 출석체크를 눌러주세요"
                actionLabel="상세로 돌아가기"
                onAction={() => router.back()}
                testID="attendance-no-cohort"
              />
            </View>
          ) : classesQuery.isPending ? (
            <ListSkeleton
              rows={5}
              thumbnail={false}
              testID="attendance-skeleton"
            />
          ) : isQueryFailed(classesQuery) ? (
            <ErrorState
              message={getApiErrorMessage(
                classesQuery.error,
                lifeStudyApiErrorMessages,
                "수업 일정을 불러오지 못했어요. 다시 시도해주세요.",
              )}
              onRetry={() => void classesQuery.refetch()}
            />
          ) : !selected || !selectedId ? (
            <BeforeFirstClass first={firstRegularClass(classes)} />
          ) : (
            <>
              <FilterChips
                items={attendable.map((c) => ({
                  key: String(c.id),
                  label: attendanceClassLabel(c),
                }))}
                active={selectedId}
                onChange={setPickedId}
                style={styles.chips}
                testIDPrefix="attendance-class"
              />
              <Roster
                key={selectedId}
                classId={selectedId}
                cohortId={cohortId}
                classLabel={attendanceClassLabel(selected)}
                classDate={selected.classDate}
                onRefreshClasses={() => void classesQuery.refetch()}
              />
            </>
          )}
        </View>
        <GlassTopBar
          title="출석체크"
          subtitle={title}
          back
          onBack={() => router.back()}
          testID="attendance-top-bar"
        />
      </View>
    </Screen>
  );
}

function BeforeFirstClass({ first }: { first?: { classDate: string } }) {
  const date = formatMonthDay(first?.classDate);
  return (
    <Empty
      icon="calendar"
      title="아직 수업 전이에요"
      description={
        date
          ? `${date} 1주차 수업부터 출석할 수 있어요`
          : "수업 일정이 정해지면 출석할 수 있어요"
      }
      testID="attendance-before-first-class"
    />
  );
}

function Roster({
  classId,
  cohortId,
  classLabel,
  classDate,
  onRefreshClasses,
}: {
  classId: string;
  cohortId: string;
  classLabel: string;
  classDate: string;
  /** 당겨서 새로고침할 때 주차 목록도 함께 다시 받는다. */
  onRefreshClasses: () => void;
}) {
  const rosterQuery = useLifeStudyAttendanceRoster(classId);
  const mutation = useSetLifeStudyAttendance(classId, cohortId);
  // 저장 중인 줄만 잠근다. 다른 수강생은 저장을 기다리지 않고 바로 누를 수 있다.
  const [savingIds, setSavingIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  if (rosterQuery.isPending) {
    return (
      <ListSkeleton rows={5} thumbnail={false} testID="attendance-skeleton" />
    );
  }
  if (isQueryFailed(rosterQuery) || !rosterQuery.data) {
    return (
      <ErrorState
        message={getApiErrorMessage(
          rosterQuery.error,
          lifeStudyApiErrorMessages,
          "출석부를 불러오지 못했어요. 다시 시도해주세요.",
        )}
        onRetry={() => void rosterQuery.refetch()}
      />
    );
  }

  const roster = rosterQuery.data;
  // 이름순 고정: 출석을 눌러도 줄 자리가 바뀌지 않는다
  const students = sortStudentsByName(roster.students);
  const attendedCount = students.filter((s) => s.attended).length;
  const absentCount = students.length - attendedCount;
  const date = formatMonthDay(classDate);

  const toggle = (student: LifeStudyAttendanceStudentDto) => {
    if (savingIds.has(student.userId)) return;
    setSavingIds((current) => new Set(current).add(student.userId));
    mutation
      .mutateAsync({ userId: student.userId, attended: !student.attended })
      .catch((err: unknown) =>
        alertApiError(
          "출석 처리 실패",
          err,
          lifeStudyApiErrorMessages,
          "출석을 처리하지 못했어요. 다시 시도해주세요.",
        ),
      )
      .finally(() =>
        setSavingIds((current) => {
          const next = new Set(current);
          next.delete(student.userId);
          return next;
        }),
      );
  };

  return (
    <PageScrollView
      contentContainerStyle={styles.body}
      refreshControl={
        <RefreshControl
          refreshing={rosterQuery.isRefetching}
          onRefresh={() => {
            void rosterQuery.refetch();
            onRefreshClasses();
          }}
          tintColor={theme.colors.primary}
          colors={[theme.colors.primary]}
        />
      }
      testID="attendance-roster"
    >
      <Card variant="accent" style={styles.summary} testID="attendance-summary">
        <AppText variant="label" tone="muted">
          {date ? `${classLabel} · ${date}` : classLabel}
        </AppText>
        <AppText variant="heading">
          출석{" "}
          <AppText variant="heading" tone="brand">
            {attendedCount}
          </AppText>{" "}
          / {students.length}명
        </AppText>
        {students.length > 0 ? (
          <AppText variant="label">
            {absentCount > 0
              ? `아직 안 온 분 ${absentCount}명`
              : "모두 출석했어요"}
          </AppText>
        ) : null}
      </Card>
      {students.length === 0 ? (
        <Empty
          size="section"
          title="수강생이 없어요"
          style={styles.emptySection}
          testID="attendance-empty"
        />
      ) : (
        students.map((student) => (
          <StudentRow
            key={student.userId}
            student={student}
            totalClassCount={roster.totalClassCount}
            saving={savingIds.has(student.userId)}
            onPress={() => toggle(student)}
          />
        ))
      )}
    </PageScrollView>
  );
}

/**
 * 수강생 한 줄. 줄 전체가 누름 영역이고, 다시 누르면 출석이 취소된다.
 * 출석한 줄은 옅은 초록 바탕 + ✓ 출석함, 안 온 줄은 흰 바탕 + 테두리 "출석".
 */
function StudentRow({
  student,
  totalClassCount,
  saving,
  onPress,
}: {
  student: LifeStudyAttendanceStudentDto;
  totalClassCount: number;
  saving: boolean;
  onPress: () => void;
}) {
  const name = student.userName || "이름 없음";
  const attended = student.attended;
  return (
    <MotionPressable
      accessibilityRole="button"
      accessibilityLabel={attended ? `${name} 출석 취소` : `${name} 출석`}
      accessibilityState={{
        selected: attended,
        busy: saving,
        disabled: saving,
      }}
      disabled={saving}
      onPress={onPress}
      style={[styles.row, attended ? styles.rowOn : null]}
      testID={`attendance-row-${student.userId}`}
    >
      <Avatar name={name} size={40} />
      <View style={styles.rowText}>
        <AppText variant="body" weight="semibold" numberOfLines={1}>
          {name}
        </AppText>
        <AppText variant="label" tone="muted">
          출석 {student.attendCount}
          {totalClassCount > 0 ? ` / ${totalClassCount}회` : "회"}
        </AppText>
      </View>
      <View
        style={[styles.mark, attended ? styles.markOn : styles.markOff]}
        testID={`attendance-toggle-${student.userId}`}
      >
        {saving ? (
          <ActivityIndicator
            size="small"
            color={attended ? theme.colors.successText : theme.colors.primary}
          />
        ) : (
          <>
            {attended ? (
              <AppIcon
                name="check"
                size={16}
                color={theme.colors.successText}
              />
            ) : null}
            <AppText
              variant="label"
              weight="semibold"
              tone={attended ? "success" : "brand"}
            >
              {attended ? "출석함" : "출석"}
            </AppText>
          </>
        )}
      </View>
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  content: {
    flex: 1,
  },
  chips: {
    flexGrow: 0,
    marginTop: theme.spacing[1],
    marginBottom: theme.spacing[2],
  },
  noCohort: {
    flex: 1,
    justifyContent: "center",
  },
  body: {
    gap: theme.spacing[2],
    paddingHorizontal: theme.layout.screenX,
    paddingBottom: theme.spacing[8],
  },
  summary: {
    gap: 2,
    marginBottom: theme.spacing[2],
  },
  emptySection: {
    marginTop: theme.spacing[2],
  },
  row: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[3],
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  rowOn: {
    backgroundColor: theme.colors.successSubtle,
    borderColor: theme.colors.successSubtle,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  mark: {
    minWidth: 80,
    minHeight: 36,
    paddingVertical: theme.spacing[1],
    paddingHorizontal: theme.spacing[3],
    borderRadius: theme.radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing[1],
  },
  markOn: {
    backgroundColor: theme.colors.surface,
  },
  markOff: {
    borderWidth: 1,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surface,
  },
});
