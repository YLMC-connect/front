import { useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { theme } from "../../../constants/theme";
import { AppIcon, type AppIconName } from "../../ui/app-icon";
import { AppText, Avatar, Badge, Button, Card, ErrorState } from "../../ui";
import type { BadgeTone } from "../../ui/display";
import { BarFooter, ThinBar } from "../LifeStudyCardParts";
import {
  formatMonthDay,
  lessonTitle,
  type MyLifeStudyRow,
  type MyLifeStudySection,
} from "../lifeStudyFormat";

/** 커리큘럼은 처음에 3주까지만 보이고 나머지는 "전체 보기" 로 편다. 수강 중이면 이번 주까지 보인다. */
const LESSON_PREVIEW_COUNT = 3;

export type DetailBadge = { tone: BadgeTone; label: string };

export type DetailRow = {
  key: string;
  icon: AppIconName;
  text: string;
  /** 글 아래 작은 줄 */
  sub?: string;
  /** 오른쪽 글 */
  right?: string;
  rightTone?: "muted" | "brand" | "warning";
  /** 연한 파란 바탕으로 강조(다음 수업) */
  highlight?: boolean;
};

/**
 * 상세 맨 위 흰 카드 한 장: 상태 배지 → "N기 과정명" → 소개 · 필수/선택 →
 * (수강 중) 진도 막대·주차·출석 → 정보 줄(다음 수업 · 일정 · 자리 · 마감).
 * 같은 값이 두 번 나오지 않게 줄은 화면이 골라 넘긴다.
 */
export function DetailHero({
  badge,
  cohort,
  title,
  sub,
  mine,
  rows,
}: {
  badge: DetailBadge;
  cohort?: string;
  title: string;
  sub?: string;
  mine?: { row: MyLifeStudyRow; section: MyLifeStudySection["key"] };
  rows: (DetailRow | undefined)[];
}) {
  const ongoing = mine?.section === "ongoing" ? mine.row : undefined;
  const week = ongoing?.week?.replace(/(\d+)\s*\/\s*(\d+)/, "$1 / $2");
  const items = rows.filter((row): row is DetailRow => Boolean(row));
  return (
    <Card variant="view" testID="life-study-detail-hero">
      <View style={styles.badgeRow}>
        <Badge tone={badge.tone}>{badge.label}</Badge>
      </View>
      <AppText variant="title">
        {cohort ? (
          <AppText variant="title" tone="brand">
            {`${cohort} `}
          </AppText>
        ) : null}
        {title}
      </AppText>
      {sub ? (
        <AppText variant="label" tone="muted" style={styles.heroSub}>
          {sub}
        </AppText>
      ) : null}
      {ongoing ? (
        <View style={styles.heroProgress} testID="life-study-detail-mine">
          {ongoing.progress != null ? (
            <ThinBar
              value={ongoing.progress}
              label={ongoing.week ?? "진도"}
              testID="life-study-detail-mine-progress"
            />
          ) : null}
          <BarFooter
            left={week ?? ongoing.period}
            right={ongoing.attendance}
            rightTone="muted"
          />
        </View>
      ) : null}
      {items.length > 0 ? (
        <View style={styles.rows} testID="life-study-detail-info">
          {items.map((row, index) => (
            <View
              key={row.key}
              style={[
                styles.infoRow,
                row.highlight
                  ? styles.infoRowHighlight
                  : index > 0 && !items[index - 1]?.highlight
                    ? styles.infoRowBorder
                    : null,
              ]}
              testID={`life-study-detail-row-${row.key}`}
            >
              <AppIcon
                name={row.icon}
                size={16}
                color={
                  row.highlight
                    ? theme.colors.primary
                    : theme.colors.textDisabled
                }
              />
              <View style={styles.flex}>
                <AppText
                  variant="label"
                  weight={row.highlight ? "semibold" : undefined}
                >
                  {row.text}
                </AppText>
                {row.sub ? (
                  <AppText variant="caption" tone="muted">
                    {row.sub}
                  </AppText>
                ) : null}
              </View>
              {row.right ? (
                <AppText
                  variant="label"
                  weight={row.rightTone === "muted" ? undefined : "semibold"}
                  tone={row.rightTone === "brand" ? "brand" : "muted"}
                  style={
                    row.rightTone === "warning" ? styles.warningText : null
                  }
                >
                  {row.right}
                </AppText>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

/** 함께하는 분: 강사·팀장. 같은 사람이면 한 줄("강사·팀장"). */
export function DetailPeople({
  instructor,
  teamLeader,
}: {
  instructor?: string;
  teamLeader?: string;
}) {
  const people =
    instructor && teamLeader && instructor === teamLeader
      ? [{ name: instructor, role: "강사·팀장" }]
      : [
          instructor ? { name: instructor, role: "강사" } : undefined,
          teamLeader ? { name: teamLeader, role: "팀장" } : undefined,
        ].filter((person) => person !== undefined);
  if (people.length === 0) return null;
  return (
    <DetailSection title="함께하는 분" testID="life-study-detail-people">
      {people.map((person) => (
        <View key={person.role} style={styles.person}>
          <Avatar name={person.name} size={32} />
          <View>
            <AppText variant="body" weight="semibold">
              {person.name}
            </AppText>
            <AppText variant="caption" tone="muted">
              {person.role}
            </AppText>
          </View>
        </View>
      ))}
    </DetailSection>
  );
}

/** 안내: 아이콘 + 글 줄들(장소·교재·대상·조건·신청 기간). 빈 줄은 뺀다. */
export function DetailNotes({
  notes,
}: {
  notes: ({ icon: AppIconName; text: string; key: string } | undefined)[];
}) {
  const items = notes.filter((note) => note !== undefined);
  if (items.length === 0) return null;
  return (
    <DetailSection title="안내" testID="life-study-detail-notes">
      {items.map((note) => (
        <View
          key={note.key}
          style={styles.note}
          testID={`life-study-detail-note-${note.key}`}
        >
          <AppIcon
            name={note.icon}
            size={16}
            color={theme.colors.textDisabled}
          />
          <AppText variant="label" tone="muted" style={styles.flex}>
            {note.text}
          </AppText>
        </View>
      ))}
    </DetailSection>
  );
}

function DetailSection({
  title,
  right,
  children,
  testID,
}: {
  title: string;
  right?: string;
  children: ReactNode;
  testID?: string;
}) {
  return (
    <Card variant="view" style={styles.card} testID={testID}>
      <View style={styles.sectionHead}>
        <AppText variant="body" weight="bold" accessibilityRole="header">
          {title}
        </AppText>
        {right ? (
          <AppText variant="caption" tone="muted">
            {right}
          </AppText>
        ) : null}
      </View>
      <View style={styles.sectionBody}>{children}</View>
    </Card>
  );
}

/**
 * 커리큘럼: 주차 번호 동그라미 + 수업 이름.
 * 수강 중이면 지난 주차는 채운 ✓, 이번 주차는 테두리와 "이번 주" 로 보인다(주차별 출석은 서버가 주지 않는다).
 */
export function DetailCurriculum({
  lessons,
  currentWeek,
  isError,
  error,
  onRetry,
}: {
  lessons: readonly {
    id: string | number;
    orderNum: number;
    lessonName: string;
  }[];
  currentWeek?: number;
  isError: boolean;
  error?: unknown;
  onRetry: () => void;
}) {
  const preview = Math.max(LESSON_PREVIEW_COUNT, (currentWeek ?? 0) + 1);
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? lessons : lessons.slice(0, preview);
  const hidden = lessons.length - visible.length;
  return (
    <DetailSection
      title="커리큘럼"
      right={lessons.length > 0 ? `${lessons.length}주` : undefined}
    >
      {lessons.length > 0 ? (
        <View testID="life-study-curriculum">
          {visible.map((lesson) => {
            const done = currentWeek != null && lesson.orderNum < currentWeek;
            const current =
              currentWeek != null && lesson.orderNum === currentWeek;
            return (
              <View
                key={lesson.id}
                style={styles.lessonRow}
                testID={`life-study-lesson-${lesson.orderNum}`}
              >
                <View
                  style={[
                    styles.dot,
                    done ? styles.dotDone : null,
                    current ? styles.dotCurrent : null,
                  ]}
                >
                  {done ? (
                    <AppIcon
                      name="check"
                      size={12}
                      color={theme.colors.onPrimary}
                    />
                  ) : (
                    <AppText
                      variant="caption"
                      weight="semibold"
                      tone={current ? "brand" : "muted"}
                    >
                      {lesson.orderNum}
                    </AppText>
                  )}
                </View>
                <AppText
                  variant="body"
                  weight={current ? "semibold" : undefined}
                  tone={done ? "muted" : "primary"}
                  style={styles.flex}
                >
                  {lessonTitle(lesson.lessonName)}
                </AppText>
                {current ? (
                  <AppText variant="caption" weight="semibold" tone="brand">
                    이번 주
                  </AppText>
                ) : null}
              </View>
            );
          })}
          {lessons.length > preview ? (
            <View style={styles.lessonToggle}>
              <Button
                variant="text"
                onPress={() => setShowAll((value) => !value)}
                testID="life-study-curriculum-toggle"
              >
                {showAll ? "접기" : `전체 보기 (${hidden}주 더)`}
              </Button>
            </View>
          ) : null}
        </View>
      ) : isError ? (
        <ErrorState
          size="section"
          error={error}
          onRetry={onRetry}
          testID="life-study-curriculum-error"
        />
      ) : (
        <AppText
          variant="label"
          tone="muted"
          testID="life-study-curriculum-empty"
        >
          등록된 커리큘럼이 없어요
        </AppText>
      )}
    </DetailSection>
  );
}

/** 아래 신청 바 왼쪽 글: "12.14 마감" / "27자리 남음". */
export function ApplyBarInfo({
  deadline,
  seats,
}: {
  deadline?: string;
  seats?: number;
}) {
  const day = formatMonthDay(deadline);
  if (!day && seats == null) return null;
  return (
    <View testID="life-study-detail-deadline">
      {day ? (
        <AppText variant="caption" tone="muted">
          {day} 마감
        </AppText>
      ) : null}
      {seats != null ? (
        <AppText variant="label" weight="semibold">
          {seats}자리 남음
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing[2],
    marginBottom: theme.spacing[2],
  },
  heroSub: {
    marginTop: 2,
  },
  heroProgress: {
    marginTop: theme.spacing[3],
  },
  card: {
    marginTop: theme.spacing[3],
  },
  rows: {
    marginTop: theme.spacing[3],
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    paddingVertical: theme.spacing[3],
  },
  infoRowBorder: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.surfaceSubtle,
  },
  infoRowHighlight: {
    backgroundColor: theme.colors.infoSubtle,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing[3],
  },
  warningText: {
    color: theme.colors.warningText,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionBody: {
    marginTop: theme.spacing[3],
    gap: theme.spacing[3],
  },
  person: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
  },
  note: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
  },
  lessonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
    paddingVertical: theme.spacing[2],
  },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.surfaceSubtle,
  },
  dotDone: {
    backgroundColor: theme.colors.primary,
  },
  dotCurrent: {
    backgroundColor: theme.colors.surface,
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  lessonToggle: {
    alignItems: "flex-start",
  },
});
