import type { LifeStudyOverviewCourse } from "../types/lifeStudy";

/**
 * 신청 가능 과정의 기수 번호. 서버가 기수 번호를 주지 않은 항목은 과정 번호로 대신한다.
 * 신청 요청(`/cohorts/{cohortId}/attend`)에 쓰는 값과 같다.
 */
export function openCohortKey(course: LifeStudyOverviewCourse) {
  return course.cohortId || course.id;
}

/**
 * 신청 가능 목록에서 요청한 기수를 찾는다.
 * 과정 번호와 기수 번호는 서로 다른 번호라 섞어 비교하지 않는다.
 * 기수 번호를 받았으면 기수 번호로만 찾고, 없으면 다른 기수로 대신하지 않는다.
 */
export function findOpenCohort(
  courses: readonly LifeStudyOverviewCourse[] | undefined,
  { cohortId, courseId }: { cohortId?: string; courseId?: string },
) {
  if (!courses) return undefined;
  if (cohortId) return courses.find((c) => openCohortKey(c) === cohortId);
  if (courseId) return courses.find((c) => c.id === courseId);
  return undefined;
}
