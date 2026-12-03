import { useRef } from "react";
import { BlurTargetView } from "expo-blur";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Screen } from "../../src/components/layout/Screen";
import {
  cohortLabel,
  joinParts,
  textOf,
} from "../../src/components/life-study/lifeStudyFormat";
import {
  AppText,
  Badge,
  Button,
  Card,
  Empty,
  ErrorState,
  FadeInList,
  ListSkeleton,
  GlassTopBar,
  useGlassTopBarScroll,
} from "../../src/components/ui";
import { theme } from "../../src/constants/theme";
import { useMyLifeStudies } from "../../src/hooks/useLifeStudyCourses";
import { PageScrollView } from "../../src/components/ui/no-scroll-edge";

type CourseRow = {
  key: string;
  name: string;
  meta: string;
};

const openCourses = () => router.push("/life-study");

export default function LifeStudyHistoryScreen() {
  const history = useMyLifeStudies();

  const ongoing: CourseRow[] = (history.data?.ongoing ?? []).map(
    (item, index) => ({
      key: `ongoing-${textOf(item.cohortId) ?? index}`,
      name: textOf(item.name) ?? "이름 없는 과정",
      meta: joinParts([cohortLabel(item.cohortNumber), textOf(item.period)]),
    }),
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
      };
    },
  );
  const isEmpty =
    history.isSuccess && ongoing.length === 0 && completed.length === 0;
  const blurTarget = useRef<View | null>(null);
  const glass = useGlassTopBarScroll({ contentPaddingTop: theme.spacing["2"] });

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        <BlurTargetView ref={blurTarget} style={styles.root}>
          <PageScrollView
            {...glass.scrollProps}
            contentContainerStyle={[styles.body, glass.contentStyle]}
          >
            {history.isPending ? (
              <ListSkeleton rows={3} thumbnail={false} />
            ) : null}
            {history.isError ? (
              <ErrorState
                message="수강 내역을 불러오지 못했어요. 다시 시도해 주세요."
                onRetry={() => void history.refetch()}
              />
            ) : null}
            {isEmpty ? (
              // 전체 빈 화면: 할 일 버튼은 보조 버튼(높이 48)으로 노약자도 누르기 쉽게.
              <View style={styles.empty} testID="life-study-history-empty">
                <Empty
                  icon="book-open-page-variant-outline"
                  title="수강 내역이 없어요"
                  description="지금 신청 가능한 과정을 둘러보세요"
                  style={styles.emptyState}
                />
                <View style={styles.emptyAction}>
                  <Button
                    variant="secondary"
                    onPress={openCourses}
                    testID="life-study-history-browse"
                  >
                    과정 보기
                  </Button>
                </View>
              </View>
            ) : null}
            {history.isSuccess && !isEmpty ? (
              <FadeInList style={styles.stack}>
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
          fadeProgress={glass.fadeProgress}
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
  status: "ongoing" | "completed";
  emptyText: string;
}) {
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
          title={emptyText}
          actionLabel="과정 보기"
          onAction={openCourses}
          testID={`life-study-history-${status}-empty`}
        />
      ) : (
        <Card variant="view" style={styles.groupCard}>
          {rows.map((row, index) => (
            <View
              key={row.key}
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
              <Badge tone={status === "ongoing" ? "info" : "neutral"}>
                {status === "ongoing" ? "수강중" : "수료"}
              </Badge>
            </View>
          ))}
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
  empty: {
    flex: 1,
    justifyContent: "center",
    paddingBottom: theme.spacing["8"],
  },
  emptyState: {
    flex: 0,
    paddingBottom: theme.spacing["4"],
  },
  emptyAction: {
    alignSelf: "stretch",
    paddingHorizontal: theme.spacing["6"],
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
  rowText: {
    flex: 1,
    minWidth: 0,
  },
});
