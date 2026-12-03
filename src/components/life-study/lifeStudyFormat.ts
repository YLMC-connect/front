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

export type MyLifeStudyRow = {
  key: string;
  courseId?: string;
  /** 상세 화면이 강사·장소·정원을 기수 상세로 채우도록 함께 넘긴다 */
  cohortId?: string;
  name: string;
  meta: string;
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

export function cohortLabel(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return `${value}기`;
  return textOf(value);
}

/** 마이페이지 수강 내역(`/api/mypage/activities/life-studies`)을 신청 중·수강 중·수료 세 묶음으로. */
export function buildMyLifeStudySections(
  data: MyPageLifeStudyHistoryDto | undefined,
): MyLifeStudySection[] {
  if (!data) return [];
  const sections: MyLifeStudySection[] = [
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
          meta: joinParts([
            cohortLabel(item.cohortNumber),
            start ? `${start} 개강` : undefined,
          ]),
        };
      }),
    },
    {
      key: "ongoing",
      title: "수강 중",
      rows: data.ongoing.map((item, index) => ({
        key: `ongoing-${textOf(item.cohortId) ?? index}`,
        courseId: textOf(item.lifeStudyId),
        cohortId: textOf(item.cohortId),
        name: textOf(item.name) ?? "이름 없는 과정",
        meta: joinParts([cohortLabel(item.cohortNumber), textOf(item.period)]),
      })),
    },
    {
      key: "completed",
      title: "수료",
      rows: data.completed.map((item, index) => {
        const completedAt = textOf(item.completedAt);
        return {
          key: `completed-${textOf(item.cohortId) ?? index}`,
          courseId: textOf(item.lifeStudyId),
          cohortId: textOf(item.cohortId),
          name: textOf(item.name) ?? "이름 없는 과정",
          meta: joinParts([
            cohortLabel(item.cohortNumber),
            completedAt ? `${completedAt} 수료` : undefined,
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

/** 신청 가능 과정의 마감 줄: "01.01까지 신청 · 28자리 남음". 있는 값만 잇는다. */
export function courseDeadlineLine(course: LifeStudyOverviewCourse) {
  const deadline = formatMonthDay(course.applicationEndDate);
  const seats = seatsLeft(course);
  return joinParts([
    deadline ? `${deadline}까지 신청` : "신청 가능",
    seats != null ? `${seats}자리 남음` : undefined,
  ]);
}

/**
 * 커리큘럼 수업 이름에서 앞에 붙은 주차("1주 - ", "1주차: ")를 뗀다. 화면이 "1주차" 를 따로 보여서
 * "1주차 · 1주 - 생명" 처럼 두 번 보이지 않게 한다. 떼고 나면 비는 이름은 그대로 둔다.
 */
export function lessonTitle(name: string) {
  const stripped = name.replace(/^\s*\d+\s*주\s*차?\s*[-–—:.·)]?\s*/, "");
  return stripped.trim() ? stripped.trim() : name.trim();
}
