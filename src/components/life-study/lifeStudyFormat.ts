import type { LifeStudyOverviewCourse } from "../../types/lifeStudy";
import type { MyPageLifeStudyHistoryDto } from "../../types/mypageApi";

const YOIL = ["일", "월", "화", "수", "목", "금", "토"] as const;

/** `YYYY-MM-DD` → `MM.DD`. 형식이 다르면 undefined. */
export function formatMonthDay(date?: string | null) {
  const match = date ? /^\d{4}-(\d{2})-(\d{2})/.exec(date) : null;
  return match ? `${match[1]}.${match[2]}` : undefined;
}

/** "2026-06-01 ~ 2026-06-14" → "06.01 ~ 06.14". 날짜가 아닌 칸은 그대로. */
export function formatPeriod(period?: string) {
  if (!period) return undefined;
  return period
    .split(" ~ ")
    .map((date) => formatMonthDay(date) ?? date)
    .join(" ~ ");
}

/** 수업 요일(0=일 ~ 6=토) → "수요일". */
export function yoilLabel(yoil?: number | null) {
  return yoil != null && YOIL[yoil] ? `${YOIL[yoil]}요일` : undefined;
}

/** 일정: "06.17 개강 · 수요일" 처럼 있는 값만 잇는다. */
export function courseScheduleLabel(course: LifeStudyOverviewCourse) {
  const start = formatMonthDay(course.lifeStudyDate);
  return joinParts([
    start ? `${start} 개강` : undefined,
    yoilLabel(course.yoil),
  ]);
}

/**
 * 삶공부 카드·상세 공통 회색 줄: `12기 · 7주 · 강사 ○○ · 팀장 ○○`.
 * 기수는 기수 카드에서만(withCohort) 앞에 붙인다. 빈 값은 건너뛴다.
 */
export function courseMetaLine(
  course: LifeStudyOverviewCourse,
  { withCohort = true, withPeople = true } = {},
) {
  return joinParts([
    withCohort ? cohortLabel(course.cohortNumber) : undefined,
    course.weekCount > 0 ? `${course.weekCount}주` : undefined,
    withPeople && course.instructorName
      ? `강사 ${course.instructorName}`
      : undefined,
    withPeople && course.teamLeaderName
      ? `팀장 ${course.teamLeaderName}`
      : undefined,
  ]);
}

/** "매주 토 · 12주". 요일·주 수 중 있는 값만. */
export function courseWeeklyLabel(course: LifeStudyOverviewCourse) {
  const day = course.yoil != null ? YOIL[course.yoil] : undefined;
  return joinParts([
    day ? `매주 ${day}` : undefined,
    course.weekCount > 0 ? `${course.weekCount}주` : undefined,
  ]);
}

/**
 * 마지막 수업일(YYYY-MM-DD). 서버가 주지 않아 개강일에 (주 수 - 1)주를 더해 구한다.
 * 개강일이나 주 수를 모르면 undefined.
 */
export function courseLastClassDate(course: LifeStudyOverviewCourse) {
  const match = course.lifeStudyDate
    ? /^(\d{4})-(\d{2})-(\d{2})/.exec(course.lifeStudyDate)
    : null;
  if (!match || course.weekCount <= 0) return undefined;
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  date.setUTCDate(date.getUTCDate() + (course.weekCount - 1) * 7);
  return date.toISOString().slice(0, 10);
}

/** 수업 기간 "11.14 ~ 01.30". 마지막 날을 모르면 "11.14 개강". */
export function coursePeriodLabel(course: LifeStudyOverviewCourse) {
  const start = formatMonthDay(course.lifeStudyDate);
  if (!start) return undefined;
  const end = formatMonthDay(courseLastClassDate(course));
  return end ? `${start} ~ ${end}` : `${start} 개강`;
}

/** 강사·팀장 줄. 같은 사람이면 "강사·팀장 ○○" 로 합친다. */
export function coursePeopleLine(course: LifeStudyOverviewCourse) {
  const instructor = course.instructorName;
  const leader = course.teamLeaderName;
  if (instructor && leader && instructor === leader) {
    return `강사·팀장 ${instructor}`;
  }
  return joinParts([
    instructor ? `강사 ${instructor}` : undefined,
    leader ? `팀장 ${leader}` : undefined,
  ]);
}

/** 정원에서 신청 인원을 뺀 남은 자리. 정원을 모르면 undefined. */
export function seatsLeft(course: LifeStudyOverviewCourse) {
  if (course.capacity == null) return undefined;
  return Math.max(0, course.capacity - (course.enrolledCount ?? 0));
}

export function joinParts(parts: (string | undefined | null | false)[]) {
  return parts.filter(Boolean).join(" · ");
}

export function courseKindLabel(kind: LifeStudyOverviewCourse["kind"]) {
  return kind === "required" ? "필수 과정" : "선택 과정";
}

/** 카드 아래 아이콘 줄의 종류. 화면이 종류마다 아이콘을 고른다. */
export type MyLifeStudyDetailKind =
  | "start"
  | "next"
  | "week"
  | "attendance"
  | "done";

export type MyLifeStudyRow = {
  key: string;
  courseId?: string;
  /** 상세 화면이 강사·장소·정원을 기수 상세로 채우도록 함께 넘긴다 */
  cohortId?: string;
  name: string;
  /** 제목 앞 기수("3기") */
  cohort?: string;
  /** 이름 바로 아래 회색 한 줄(없으면 빈 글자) */
  meta: string;
  /** 수강 중 카드의 두 칸(진도·기간 / 다음 수업·출석). 있으면 진도 막대·아이콘 줄 대신 그린다. */
  stats?: { key: string; value: string; sub?: string }[];
  /** 수강 중 진도율(0~100). 서버 `progress` 가 숫자일 때만 */
  progress?: number;
  /** 진도 막대 왼쪽 글자. 서버 `week`("4/13주차"), 없으면 "진도" */
  progressLabel?: string;
  details: { kind: MyLifeStudyDetailKind; text: string }[];
  /** 신청 중 안내 문구(서버 `description`) */
  note?: string;
};

export type MyLifeStudySection = {
  key: "applications" | "ongoing" | "completed";
  title: string;
  rows: MyLifeStudyRow[];
};

/** 수강 내역 원소는 값 타입이 정해지지 않아(unknown) 글자·숫자일 때만 쓴다. */
export function textOf(value: unknown): string | undefined {
  if (typeof value === "string") return value.trim() || undefined;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return undefined;
}

export function numberOf(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

export function cohortLabel(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return `${value}기`;
  return textOf(value);
}

/** `YYYY-MM-DD` → `YYYY.MM.DD`. 형식이 다르면 받은 글자 그대로. */
export function formatFullDate(date?: string) {
  const match = date ? /^(\d{4})-(\d{2})-(\d{2})/.exec(date) : null;
  return match ? `${match[1]}.${match[2]}.${match[3]}` : date;
}

/** 글 안의 `YYYY-MM-DD` 를 `MM.DD` 로("다음 수업 2026-06-24" → "다음 수업 06.24"). */
export function shortenDatesIn(text?: string) {
  return text?.replace(/\b\d{4}-(\d{2})-(\d{2})\b/g, "$1.$2");
}

/** "출석 4 / 13회". 정규 수업 수를 모르면(0·없음) undefined. */
export function attendanceLabel(
  attendCount: unknown,
  totalClassCount: unknown,
) {
  const attended = numberOf(attendCount);
  const total = numberOf(totalClassCount);
  if (attended == null || total == null || total <= 0) return undefined;
  return `출석 ${attended} / ${total}회`;
}

function details(
  items: [MyLifeStudyDetailKind, string | undefined][],
): MyLifeStudyRow["details"] {
  return items.flatMap(([kind, text]) => (text ? [{ kind, text }] : []));
}

/** 마이페이지 수강 내역(`/api/mypage/activities/life-studies`)을 수강 중·신청 중·수료 세 묶음으로. */
export function buildMyLifeStudySections(
  data: MyPageLifeStudyHistoryDto | undefined,
): MyLifeStudySection[] {
  if (!data) return [];
  const sections: MyLifeStudySection[] = [
    {
      key: "ongoing",
      title: "수강 중",
      rows: data.ongoing.map((item, index) => {
        const progress = numberOf(item.progress);
        const week = textOf(item.week);
        const period = formatPeriod(textOf(item.period));
        const next = shortenDatesIn(textOf(item.nextClass));
        const attendance = attendanceLabel(
          item.attendCount,
          item.totalClassCount,
        );
        const progressText =
          week ??
          (progress == null
            ? undefined
            : `진도 ${Math.round(Math.max(0, Math.min(100, progress)))}%`);
        const stats = [
          progressText || period
            ? {
                key: "progress",
                value: progressText ?? period ?? "",
                sub: progressText ? period : undefined,
              }
            : undefined,
          next || attendance
            ? {
                key: "next",
                value: next
                  ? /^\d/.test(next)
                    ? `다음 수업 ${next}`
                    : next
                  : (attendance ?? ""),
                sub: next ? attendance : undefined,
              }
            : undefined,
        ].filter((stat) => stat !== undefined);
        return {
          key: `ongoing-${textOf(item.cohortId) ?? index}`,
          courseId: textOf(item.lifeStudyId),
          cohortId: textOf(item.cohortId),
          name: textOf(item.name) ?? "이름 없는 과정",
          cohort: cohortLabel(item.cohortNumber),
          meta: stats.length > 0 ? "" : (period ?? ""),
          stats: stats.length > 0 ? stats : undefined,
          progress:
            progress == null ? undefined : Math.max(0, Math.min(100, progress)),
          progressLabel: progress == null ? undefined : (week ?? "진도"),
          details: details([
            ["week", progress == null ? week : undefined],
            ["next", shortenDatesIn(textOf(item.nextClass))],
            [
              "attendance",
              attendanceLabel(item.attendCount, item.totalClassCount),
            ],
          ]),
        };
      }),
    },
    {
      key: "applications",
      title: "신청 중",
      rows: data.applications.map((item, index) => {
        const start = formatMonthDay(textOf(item.startDate));
        return {
          key: `applications-${textOf(item.cohortId) ?? index}`,
          courseId: textOf(item.lifeStudyId),
          cohortId: textOf(item.cohortId),
          name: textOf(item.name) ?? "이름 없는 과정",
          cohort: cohortLabel(item.cohortNumber),
          meta: "",
          details: details([["start", start ? `${start} 개강` : undefined]]),
          note: textOf(item.description),
        };
      }),
    },
    {
      key: "completed",
      title: "수료",
      rows: data.completed.map((item, index) => {
        const completedAt = formatFullDate(textOf(item.completedAt));
        return {
          key: `completed-${textOf(item.cohortId) ?? index}`,
          courseId: textOf(item.lifeStudyId),
          cohortId: textOf(item.cohortId),
          name: textOf(item.name) ?? "이름 없는 과정",
          cohort: cohortLabel(item.cohortNumber),
          meta: "",
          details: details([
            ["done", completedAt ? `${completedAt} 수료` : undefined],
            [
              "attendance",
              attendanceLabel(item.attendCount, item.totalClassCount),
            ],
          ]),
        };
      }),
    },
  ];
  return sections.filter((section) => section.rows.length > 0);
}

export type CourseKindSection = {
  kind: LifeStudyOverviewCourse["kind"];
  title: string;
  courses: LifeStudyOverviewCourse[];
};

/**
 * 과정 목록을 필수 → 선택 두 묶음으로 나눈다. 빈 묶음은 뺀다.
 * 묶음 안에서는 신청 마감이 가까운 과정이 위로 오고, 마감일이 없는 과정은 원래 순서대로 뒤에 둔다.
 */
export function groupCoursesByKind(
  courses: readonly LifeStudyOverviewCourse[],
): CourseKindSection[] {
  const kinds: LifeStudyOverviewCourse["kind"][] = ["required", "optional"];
  return kinds
    .map((kind) => ({
      kind,
      title: courseKindLabel(kind),
      courses: courses
        .map((course, index) => ({ course, index }))
        .filter(({ course }) => course.kind === kind)
        .sort((a, b) => {
          const left = a.course.applicationEndDate ?? "";
          const right = b.course.applicationEndDate ?? "";
          if (left && right && left !== right) return left < right ? -1 : 1;
          if (left && !right) return -1;
          if (!left && right) return 1;
          return a.index - b.index;
        })
        .map(({ course }) => course),
    }))
    .filter((section) => section.courses.length > 0);
}

/**
 * 커리큘럼 수업 이름에서 앞에 붙은 주차("1주 - ", "1주차: ")를 뗀다. 화면이 "1주차" 를 따로 보여서
 * "1주차 · 1주 - 생명" 처럼 두 번 보이지 않게 한다. 떼고 나면 비는 이름은 그대로 둔다.
 */
export function lessonTitle(name: string) {
  const stripped = name.replace(/^\s*\d+\s*주\s*차?\s*[-–—:.·)]?\s*/, "");
  return stripped.trim() ? stripped.trim() : name.trim();
}
