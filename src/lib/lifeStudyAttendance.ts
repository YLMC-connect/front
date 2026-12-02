import type { LifeStudyClassDto } from "../types/lifeStudyApi";

const REGULAR_CLASS = 1;

/**
 * 출석을 고를 수 있는 수업: 정규 수업 중 수업일이 오늘이거나 지난 것(날짜순).
 * 휴강은 출석할 수 없고(LST016), 아직 안 한 수업은 서버가 막는다(LST013).
 */
export function attendableClasses(
  classes: readonly LifeStudyClassDto[],
  todayKey: string,
): LifeStudyClassDto[] {
  return classes
    .filter((c) => c.classStatus === REGULAR_CLASS && c.classDate <= todayKey)
    .sort((a, b) => a.classDate.localeCompare(b.classDate));
}

/**
 * 처음 보여 줄 수업: 오늘 이전 정규 수업 중 가장 최근 것.
 * 12/1 1주차·12/8 2주차면 12/1~12/7 은 1주차, 12/8 부터 2주차. 마지막 수업 뒤에는 마지막 수업.
 * 아직 수업 전이면 undefined.
 */
export function defaultAttendanceClass(
  classes: readonly LifeStudyClassDto[],
  todayKey: string,
): LifeStudyClassDto | undefined {
  const list = attendableClasses(classes, todayKey);
  return list[list.length - 1];
}

/** 아직 수업 전일 때 안내할 첫 정규 수업 */
export function firstRegularClass(
  classes: readonly LifeStudyClassDto[],
): LifeStudyClassDto | undefined {
  return [...classes]
    .filter((c) => c.classStatus === REGULAR_CLASS)
    .sort((a, b) => a.classDate.localeCompare(b.classDate))[0];
}

/** 칩 이름: "3주차" (차수가 없으면 날짜) */
export function attendanceClassLabel(c: LifeStudyClassDto) {
  return c.classNum != null ? `${c.classNum}주차` : c.classDate.slice(5);
}
