import type { LifeStudyOverviewCourse } from "../../types/lifeStudy";
import { findOpenCohort, openCohortKey } from "../lifeStudyCohort";

function course(
  id: string,
  cohortId: string | undefined,
  title: string,
): LifeStudyOverviewCourse {
  return {
    id,
    ...(cohortId ? { cohortId } : {}),
    title,
    kind: "required",
    weekCount: 13,
    instructorName: "박귀원",
    summary: "",
  };
}

// A 과정의 과정 번호(2)가 B 과정의 기수 번호(2)와 같다.
const courseA = course("2", "5", "생명의 삶");
const courseB = course("7", "2", "새로운 삶");
const courses = [courseA, courseB];

describe("findOpenCohort", () => {
  it("finds the requested cohort even when another course id has the same number", () => {
    expect(findOpenCohort(courses, { cohortId: "2", courseId: "7" })).toBe(
      courseB,
    );
  });

  it("does not fall back to the course id when the requested cohort is not open", () => {
    expect(
      findOpenCohort(courses, { cohortId: "99", courseId: "2" }),
    ).toBeUndefined();
  });

  it("finds by course id only when no cohort id is given", () => {
    expect(findOpenCohort(courses, { courseId: "2" })).toBe(courseA);
    expect(findOpenCohort(courses, { courseId: "5" })).toBeUndefined();
  });

  it("uses the course id as the cohort key when the server sends no cohort id", () => {
    const legacy = course("3", undefined, "삶공부");
    expect(openCohortKey(legacy)).toBe("3");
    expect(findOpenCohort([legacy], { cohortId: "3" })).toBe(legacy);
  });
});
