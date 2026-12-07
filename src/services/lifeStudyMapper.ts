import {
  isRecord,
  optionalInteger,
  readInteger,
  requireInteger,
  requireKey,
  requireNullableString,
} from "../lib/parse";
import {
  invalidResponse as invalid,
  keepValidItems,
  reportResponseIssue,
} from "../lib/reportResponseIssue";
import type { Member } from "../types/common";
import type {
  LifeStudyCourse,
  LifeStudyHistory,
  LifeStudyOverview,
  LifeStudyOverviewCourse,
  LifeStudyPathOverview,
} from "../types/lifeStudy";
import type {
  LifeStudyAttendanceRosterDto,
  LifeStudyAttendanceStudentDto,
  LifeStudyClassDto,
  LifeStudyCohortDetailDto,
  LifeStudyCohortDto,
  LifeStudyDto,
  LifeStudyLessonDto,
  LifeStudyMyCompletion,
} from "../types/lifeStudyApi";

function requireNullableInteger(
  data: Record<string, unknown>,
  key: string,
  source: unknown,
) {
  requireKey(data, key, source);
  if (data[key] === null) return null;
  const value = readInteger(data[key]);
  if (value == null) invalid(source, key);
  return value;
}

export function readMyCompletions(data: unknown): LifeStudyMyCompletion[] {
  if (data == null) return [];
  if (!Array.isArray(data)) invalid(data);
  return keepValidItems(data, "lifeStudy.myCompletions", (item) => {
    if (!isRecord(item)) invalid(data);
    return {
      lifeStudyId: requireInteger(item, "lifeStudyId", data),
      lifeStudyName: requireNullableString(item, "lifeStudyName", data),
      cohortId: requireInteger(item, "cohortId", data),
      cohortNumber: optionalInteger(item, "cohortNumber"),
      attendCount: optionalInteger(item, "attendCount"),
      totalClassCount: requireNullableInteger(item, "totalClassCount", data),
      completedAt: requireNullableString(item, "completedAt", data),
    };
  });
}

const emptyMember: Member = {
  id: "",
  name: "",
  role: "USER",
};

function overviewCourseFromCompletion(
  row: LifeStudyMyCompletion,
): LifeStudyOverviewCourse {
  const completed = typeof row.completedAt === "string";
  return {
    id: String(row.lifeStudyId),
    title: row.lifeStudyName ?? "",
    kind: "optional",
    weekCount: 0,
    instructorName: "",
    summary: "",
    status: completed ? "completed" : "pending",
  };
}

function courseFromCompletion(row: LifeStudyMyCompletion): LifeStudyCourse {
  const completed = typeof row.completedAt === "string";
  return {
    id: String(row.lifeStudyId),
    title: row.lifeStudyName ?? "",
    description: "",
    instructor: emptyMember,
    schedule: "",
    location: "",
    status: completed ? "completed" : "ongoing",
    sessions: row.totalClassCount ?? 0,
    currentSession: 0,
    capacity: 0,
    enrolledCount: 0,
    isEnrolled: true,
    isCompleted: completed,
    curriculum: [],
  };
}

function historyFromCompletion(row: LifeStudyMyCompletion): LifeStudyHistory {
  const history: LifeStudyHistory = {
    id: `${row.lifeStudyId}-${row.cohortId}`,
    courseId: String(row.lifeStudyId),
    title: row.lifeStudyName ?? "",
    enrolledAt: "",
    completedSessions: 0,
    certificateIssued: false,
  };
  if (typeof row.completedAt === "string")
    history.completedAt = row.completedAt;
  return history;
}

const emptyPath = {
  completedRequired: 0,
  totalRequired: 0,
  nextRecommendation: "",
  eligibility: "",
};

export function tryReadLifeStudyList(data: unknown): LifeStudyDto[] {
  if (data == null || !Array.isArray(data)) return [];
  const result: LifeStudyDto[] = [];
  for (const [index, item] of data.entries()) {
    if (
      !isRecord(item) ||
      typeof item.id !== "number" ||
      typeof item.name !== "string"
    ) {
      reportResponseIssue({
        source: `lifeStudy.list[${index}]`,
        reason: "id·name 형식 오류",
      });
      continue;
    }
    result.push({
      id: item.id,
      name: item.name,
      studyContent:
        typeof item.studyContent === "string" ? item.studyContent : null,
      weekCount: typeof item.weekCount === "number" ? item.weekCount : 0,
      teamLeader: typeof item.teamLeader === "string" ? item.teamLeader : null,
      bookName: typeof item.bookName === "string" ? item.bookName : null,
      studyTarget:
        typeof item.studyTarget === "string" ? item.studyTarget : null,
      eligibility:
        typeof item.eligibility === "string" ? item.eligibility : null,
      required: typeof item.required === "boolean" ? item.required : false,
      officialMokja:
        typeof item.officialMokja === "boolean" ? item.officialMokja : false,
    });
  }
  return result;
}

export function tryReadLifeStudyCohortList(
  data: unknown,
): LifeStudyCohortDto[] {
  if (data == null || !Array.isArray(data)) return [];
  const result: LifeStudyCohortDto[] = [];
  for (const [index, item] of data.entries()) {
    if (
      !isRecord(item) ||
      typeof item.id !== "number" ||
      typeof item.lifeStudyId !== "number" ||
      typeof item.lifeStudyName !== "string"
    ) {
      reportResponseIssue({
        source: `lifeStudy.cohorts[${index}]`,
        reason: "id·lifeStudyId·lifeStudyName 형식 오류",
      });
      continue;
    }
    result.push({
      id: item.id,
      lifeStudyId: item.lifeStudyId,
      lifeStudyName: item.lifeStudyName,
      studyContent:
        typeof item.studyContent === "string" ? item.studyContent : null,
      cohortNumber:
        typeof item.cohortNumber === "number" ? item.cohortNumber : null,
      weekCount: typeof item.weekCount === "number" ? item.weekCount : 0,
      yoil: typeof item.yoil === "number" ? item.yoil : null,
      userNum: typeof item.userNum === "number" ? item.userNum : null,
      appliedCount:
        typeof item.appliedCount === "number" ? item.appliedCount : null,
      instructor: typeof item.instructor === "string" ? item.instructor : null,
      teamLeaderName:
        typeof item.teamLeaderName === "string" ? item.teamLeaderName : null,
      bookName: typeof item.bookName === "string" ? item.bookName : null,
      studyTarget:
        typeof item.studyTarget === "string" ? item.studyTarget : null,
      eligibility:
        typeof item.eligibility === "string" ? item.eligibility : null,
      studyPlace: typeof item.studyPlace === "string" ? item.studyPlace : null,
      startDate: typeof item.startDate === "string" ? item.startDate : null,
      endDate: typeof item.endDate === "string" ? item.endDate : null,
      lifeStudyDate:
        typeof item.lifeStudyDate === "string" ? item.lifeStudyDate : null,
      status: typeof item.status === "string" ? item.status : null,
      required: typeof item.required === "boolean" ? item.required : false,
      officialMokja:
        typeof item.officialMokja === "boolean" ? item.officialMokja : false,
    });
  }
  return result;
}

export function tryReadLifeStudyCohortDetail(
  data: unknown,
): LifeStudyCohortDetailDto | null {
  if (!isRecord(data)) return null;
  const baseList = tryReadLifeStudyCohortList([data]);
  if (baseList.length === 0) return null;
  const base = baseList[0];
  return {
    ...base,
    applied: typeof data.applied === "boolean" ? data.applied : false,
    canManageAttendance: data.canManageAttendance === true,
    lessons: readLessons(data.lessons),
  };
}

/** 기수 한 건을 목록·상세가 쓰는 과정 모델로 바꾼다. 신청 가능·담당 기수가 같이 쓴다. */
export function overviewCourseFromCohort(
  cohort: LifeStudyCohortDto,
): LifeStudyOverviewCourse {
  const appPeriod =
    cohort.startDate && cohort.endDate
      ? `${cohort.startDate} ~ ${cohort.endDate}`
      : undefined;
  return {
    id: String(cohort.lifeStudyId),
    cohortId: String(cohort.id),
    cohortNumber: cohort.cohortNumber ?? undefined,
    title: cohort.lifeStudyName,
    kind: cohort.required ? "required" : "optional",
    weekCount: cohort.weekCount ?? 0,
    // 강사와 팀장은 따로 보인다. 강사가 없다고 팀장 이름을 강사 자리에 넣지 않는다.
    instructorName: cohort.instructor ?? "",
    teamLeaderName: cohort.teamLeaderName ?? undefined,
    bookName: cohort.bookName ?? undefined,
    summary: cohort.studyContent ?? "",
    applicationPeriod: appPeriod,
    applicationEndDate: cohort.endDate ?? undefined,
    yoil: cohort.yoil ?? undefined,
    lifeStudyDate: cohort.lifeStudyDate ?? undefined,
    studyPlace: cohort.studyPlace ?? undefined,
    eligibility: cohort.eligibility ?? undefined,
    capacity: cohort.userNum ?? undefined,
    enrolledCount:
      cohort.appliedCount != null ? Number(cohort.appliedCount) : undefined,
    target: cohort.studyTarget ?? undefined,
  };
}

/** 담당 기수 목록 (`GET /api/life-study/cohorts/managed`). */
export function buildManagedCohorts(data: unknown): LifeStudyOverviewCourse[] {
  return tryReadLifeStudyCohortList(data).map(overviewCourseFromCohort);
}

/** 기수 수업일 목록. 형식이 틀린 항목은 버린다. */
export function readLifeStudyClasses(data: unknown): LifeStudyClassDto[] {
  if (!isRecord(data) || !Array.isArray(data.classes)) {
    reportResponseIssue({
      source: "lifeStudy.classes",
      reason: "classes 배열 없음",
    });
    return [];
  }
  const result: LifeStudyClassDto[] = [];
  for (const [index, item] of data.classes.entries()) {
    if (
      !isRecord(item) ||
      typeof item.id !== "number" ||
      typeof item.classDate !== "string"
    ) {
      reportResponseIssue({
        source: `lifeStudy.classes[${index}]`,
        reason: "id·classDate 형식 오류",
      });
      continue;
    }
    result.push({
      id: item.id,
      classNum: typeof item.classNum === "number" ? item.classNum : null,
      classDate: item.classDate,
      classStatus: typeof item.classStatus === "number" ? item.classStatus : 1,
      attendCount: typeof item.attendCount === "number" ? item.attendCount : 0,
    });
  }
  return result;
}

/** 수업일 출석부. 기본 형식이 틀리면 null. */
export function readLifeStudyAttendanceRoster(
  data: unknown,
): LifeStudyAttendanceRosterDto | null {
  if (
    !isRecord(data) ||
    typeof data.classId !== "number" ||
    !Array.isArray(data.students)
  ) {
    reportResponseIssue({
      source: "lifeStudy.attendance",
      reason: "classId·students 형식 오류",
    });
    return null;
  }
  const students: LifeStudyAttendanceStudentDto[] = [];
  for (const [index, item] of data.students.entries()) {
    if (!isRecord(item) || typeof item.userId !== "string") {
      reportResponseIssue({
        source: `lifeStudy.attendance.students[${index}]`,
        reason: "userId 형식 오류",
      });
      continue;
    }
    students.push({
      userId: item.userId,
      userName: typeof item.userName === "string" ? item.userName : "",
      attended: item.attended === true,
      attendCount: typeof item.attendCount === "number" ? item.attendCount : 0,
    });
  }
  return {
    classId: data.classId,
    cohortId: typeof data.cohortId === "number" ? data.cohortId : 0,
    classNum: typeof data.classNum === "number" ? data.classNum : null,
    classDate: typeof data.classDate === "string" ? data.classDate : "",
    classStatus: typeof data.classStatus === "number" ? data.classStatus : 1,
    totalClassCount:
      typeof data.totalClassCount === "number" ? data.totalClassCount : 0,
    students,
  };
}

function readLessons(value: unknown): LifeStudyLessonDto[] {
  const lessons: LifeStudyLessonDto[] = [];
  if (!Array.isArray(value)) return lessons;
  for (const item of value) {
    if (
      isRecord(item) &&
      typeof item.id === "number" &&
      typeof item.lessonName === "string"
    ) {
      lessons.push({
        id: item.id,
        lessonName: item.lessonName,
        orderNum:
          typeof item.weekNo === "number"
            ? item.weekNo
            : typeof item.orderNum === "number"
              ? item.orderNum
              : lessons.length + 1,
      });
    }
  }
  return lessons;
}

/** 과정 상세(`GET /api/life-study/{id}`)에서 주차별 커리큘럼만 읽는다. 형식이 다르면 null. */
export function tryReadLifeStudyCourseLessons(
  data: unknown,
): LifeStudyLessonDto[] | null {
  if (!isRecord(data)) return null;
  return readLessons(data.lessons);
}

export type LifeStudyOverviewSource =
  | unknown
  | {
      lifeStudies?: unknown;
      cohorts?: unknown;
      completions?: unknown;
    };

/** 수료 목록 및 전체 과정, 기수 목록을 병합하여 화면 개요를 만든다. */
export function buildLifeStudyOverview(
  data: LifeStudyOverviewSource,
): LifeStudyOverview {
  let lifeStudiesRaw: unknown = null;
  let cohortsRaw: unknown = null;
  let completionsRaw: unknown = null;

  if (Array.isArray(data)) {
    completionsRaw = data;
  } else if (isRecord(data)) {
    lifeStudiesRaw = data.lifeStudies;
    cohortsRaw = data.cohorts;
    completionsRaw = data.completions;
  }

  const myCompletions = readMyCompletions(completionsRaw);
  const completedIds = new Set(
    myCompletions
      .filter((c) => typeof c.completedAt === "string")
      .map((c) => String(c.lifeStudyId)),
  );

  const lifeStudies = tryReadLifeStudyList(lifeStudiesRaw);
  const cohorts = tryReadLifeStudyCohortList(cohortsRaw);

  const openCourses: LifeStudyOverviewCourse[] = cohorts.map((cohort) => ({
    ...overviewCourseFromCohort(cohort),
    status: "recommended",
  }));

  let courses: LifeStudyOverviewCourse[];
  if (lifeStudies.length > 0) {
    courses = lifeStudies.map((study) => {
      const isCompleted = completedIds.has(String(study.id));
      const matchingOpen = openCourses.find((c) => c.id === String(study.id));
      return {
        id: String(study.id),
        cohortId: matchingOpen?.cohortId,
        // 모집 중인 기수가 있으면 그 기수 번호로 "N기 모집 중" 을 보인다
        cohortNumber: matchingOpen?.cohortNumber,
        title: study.name,
        kind: study.required ? "required" : "optional",
        weekCount: study.weekCount ?? 0,
        // 과정 단위 응답에는 강사가 없고 팀장만 있다
        instructorName: "",
        teamLeaderName: study.teamLeader ?? undefined,
        bookName: study.bookName ?? undefined,
        eligibility: study.eligibility ?? undefined,
        summary: study.studyContent ?? "",
        status: isCompleted ? "completed" : "pending",
        target: study.studyTarget ?? undefined,
      };
    });
  } else {
    courses = myCompletions.map(overviewCourseFromCompletion);
  }

  let path: LifeStudyPathOverview;
  if (lifeStudies.length > 0) {
    const requiredStudies = lifeStudies.filter((s) => s.required);
    const totalRequired = requiredStudies.length;
    const completedRequired = requiredStudies.filter((s) =>
      completedIds.has(String(s.id)),
    ).length;
    const nextRequired = requiredStudies.find(
      (s) => !completedIds.has(String(s.id)),
    );
    path = {
      completedRequired,
      totalRequired,
      nextRecommendation: nextRequired
        ? nextRequired.name
        : totalRequired > 0
          ? "모든 필수 과정 수료 완료"
          : "",
      eligibility:
        nextRequired?.eligibility ||
        (totalRequired > 0 ? "등록교인 누구나" : ""),
    };
  } else {
    path = { ...emptyPath };
  }

  return {
    path,
    openCourses,
    courses,
  };
}

export function buildLifeStudyCourses(data: unknown): LifeStudyCourse[] {
  const studies = tryReadLifeStudyList(data);
  if (studies.length > 0) {
    return studies.map((study) => ({
      id: String(study.id),
      title: study.name,
      description: study.studyContent ?? "",
      instructor: {
        id: "",
        name: study.teamLeader ?? "",
        role: "USER",
      },
      schedule: "",
      location: "",
      status: "ongoing",
      sessions: study.weekCount ?? 0,
      currentSession: 0,
      capacity: 0,
      enrolledCount: 0,
      isEnrolled: false,
      isCompleted: false,
      curriculum: [],
    }));
  }
  return readMyCompletions(data).map(courseFromCompletion);
}

export function buildLifeStudyHistories(data: unknown): LifeStudyHistory[] {
  return readMyCompletions(data).map(historyFromCompletion);
}
