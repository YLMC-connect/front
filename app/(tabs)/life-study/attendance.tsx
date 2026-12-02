import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Screen } from "../../../src/components/layout/Screen";
import { routeId } from "../../../src/components/life-study/detail/lifeStudyDetailData";
import { formatMonthDay } from "../../../src/components/life-study/lifeStudyFormat";
import { AppIcon } from "../../../src/components/ui/app-icon";
import {
  AppText,
  Empty,
  ErrorState,
  FilterChips,
  ListSkeleton,
  MotionPressable,
  TopBar,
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
} from "../../../src/lib/lifeStudyAttendance";
import type { LifeStudyAttendanceStudentDto } from "../../../src/types/lifeStudyApi";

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

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.root}>
        <TopBar
          title="출석체크"
          subtitle={title}
          back
          onBack={() => router.back()}
        />
        {!cohortId ? (
          <Empty
            icon="book-open-page-variant-outline"
            title="기수 정보를 찾을 수 없어요"
          />
        ) : classesQuery.isPending ? (
          <ListSkeleton
            rows={5}
            thumbnail={false}
            testID="attendance-skeleton"
          />
        ) : classesQuery.isError ? (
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
            />
          </>
        )}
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
}: {
  classId: string;
  cohortId: string;
  classLabel: string;
  classDate: string;
}) {
  const rosterQuery = useLifeStudyAttendanceRoster(classId);
  const mutation = useSetLifeStudyAttendance(classId, cohortId);
  const pendingUserId = mutation.isPending
    ? mutation.variables?.userId
    : undefined;

  if (rosterQuery.isPending) {
    return (
      <ListSkeleton rows={5} thumbnail={false} testID="attendance-skeleton" />
    );
  }
  if (rosterQuery.isError || !rosterQuery.data) {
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
  const attendedCount = roster.students.filter((s) => s.attended).length;

  const toggle = (student: LifeStudyAttendanceStudentDto) => {
    if (mutation.isPending) return;
    mutation.mutate(
      { userId: student.userId, attended: !student.attended },
      {
        onError: (err) =>
          Alert.alert(
            "출석 처리 실패",
            getApiErrorMessage(
              err,
              lifeStudyApiErrorMessages,
              "출석을 처리하지 못했어요. 다시 시도해주세요.",
            ),
          ),
      },
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.body} testID="attendance-roster">
      <View style={styles.summary}>
        <AppText variant="body" weight="bold">
          {classLabel}
          <AppText variant="label" tone="muted">
            {"  "}
            {formatMonthDay(classDate)}
          </AppText>
        </AppText>
        <AppText variant="label" tone="muted">
          출석{" "}
          <AppText variant="label" weight="semibold" tone="brand">
            {attendedCount}
          </AppText>{" "}
          / {roster.students.length}명
        </AppText>
      </View>
      {roster.students.length === 0 ? (
        <Empty
          icon="account-multiple-outline"
          title="수강생이 없어요"
          testID="attendance-empty"
        />
      ) : (
        roster.students.map((student) => (
          <View
            key={student.userId}
            style={styles.row}
            testID={`attendance-row-${student.userId}`}
          >
            <View style={styles.rowText}>
              <AppText variant="body" weight="semibold" numberOfLines={1}>
                {student.userName || "이름 없음"}
              </AppText>
              <AppText variant="caption" tone="muted">
                출석 {student.attendCount}
                {roster.totalClassCount > 0
                  ? ` / ${roster.totalClassCount}회`
                  : "회"}
              </AppText>
            </View>
            <AttendToggle
              attended={student.attended}
              loading={pendingUserId === student.userId}
              disabled={mutation.isPending}
              name={student.userName}
              onPress={() => toggle(student)}
              testID={`attendance-toggle-${student.userId}`}
            />
          </View>
        ))
      )}
    </ScrollView>
  );
}

/** 오른쪽 출석 버튼: 미출석은 테두리 "출석", 출석은 채운 "출석함". 다시 누르면 취소된다. */
function AttendToggle({
  attended,
  loading,
  disabled,
  name,
  onPress,
  testID,
}: {
  attended: boolean;
  loading: boolean;
  disabled: boolean;
  name: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <MotionPressable
      accessibilityRole="button"
      accessibilityLabel={attended ? `${name} 출석 취소` : `${name} 출석`}
      accessibilityState={{ selected: attended, busy: loading, disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={[styles.toggle, attended ? styles.toggleOn : styles.toggleOff]}
      testID={testID}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={attended ? theme.colors.onPrimary : theme.colors.primary}
        />
      ) : (
        <>
          {attended ? (
            <AppIcon name="check" size={16} color={theme.colors.onPrimary} />
          ) : null}
          <AppText
            variant="label"
            weight="semibold"
            tone={attended ? "inverse" : "brand"}
          >
            {attended ? "출석함" : "출석"}
          </AppText>
        </>
      )}
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  chips: {
    flexGrow: 0,
    marginTop: theme.spacing[1],
    marginBottom: theme.spacing[2],
  },
  body: {
    paddingBottom: theme.spacing[8],
  },
  summary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: theme.layout.screenX,
    paddingVertical: theme.spacing[3],
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
    marginHorizontal: theme.layout.screenX,
    paddingVertical: theme.spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  toggle: {
    minWidth: 76,
    height: 36,
    paddingHorizontal: theme.spacing[3],
    borderRadius: theme.radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing[1],
    borderWidth: 1,
  },
  toggleOn: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  toggleOff: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.primary,
  },
});
