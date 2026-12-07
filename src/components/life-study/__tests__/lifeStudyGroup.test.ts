import type { LifeStudyOverviewCourse } from "../../../types/lifeStudy";
import { groupCoursesByKind, lessonTitle } from "../lifeStudyFormat";

function course(
  id: string,
  kind: LifeStudyOverviewCourse["kind"],
  applicationEndDate?: string,
): LifeStudyOverviewCourse {
  return {
    id,
    title: id,
    kind,
    weekCount: 12,
    instructorName: "",
    summary: "",
    applicationEndDate,
  };
}

describe("groupCoursesByKind", () => {
  it("필수 묶음을 먼저, 선택 묶음을 뒤에 두고 빈 묶음은 뺀다", () => {
    const sections = groupCoursesByKind([
      course("a", "optional"),
      course("b", "required"),
    ]);
    expect(sections.map((section) => section.title)).toEqual([
      "필수 과정",
      "선택 과정",
    ]);
    expect(groupCoursesByKind([course("a", "optional")])).toHaveLength(1);
  });

  it("묶음 안에서 마감이 가까운 과정을 위로, 마감일 없는 과정은 원래 순서로 뒤에 둔다", () => {
    const [required] = groupCoursesByKind([
      course("none-1", "required"),
      course("late", "required", "2027-01-01"),
      course("none-2", "required"),
      course("soon", "required", "2026-12-31"),
    ]);
    expect(required?.courses.map((item) => item.id)).toEqual([
      "soon",
      "late",
      "none-1",
      "none-2",
    ]);
  });
});

describe("lessonTitle", () => {
  it.each([
    ["1주 - 생명", "생명"],
    ["2주차: 의삶", "의삶"],
    ["10주 – 새 계명", "새 계명"],
    ["3주차 생", "생"],
    ["생명의 시작", "생명의 시작"],
    ["1주", "1주"],
  ])("%s → %s", (name, expected) => {
    expect(lessonTitle(name)).toBe(expected);
  });
});
