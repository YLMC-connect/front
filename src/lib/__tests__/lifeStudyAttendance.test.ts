import {
  attendableClasses,
  attendanceClassLabel,
  defaultAttendanceClass,
  firstRegularClass,
  mergeAttendanceResponse,
  sortStudentsByName,
} from "../lifeStudyAttendance";
import type { LifeStudyClassDto } from "../../types/lifeStudyApi";

function cls(
  id: number,
  classDate: string,
  classNum: number | null,
  classStatus = 1,
): LifeStudyClassDto {
  return { id, classDate, classNum, classStatus, attendCount: 0 };
}

// 1주차 12/1, 2주차 12/8, 12/15 휴강, 3주차 12/22(보강으로 밀림)
const classes = [
  cls(3, "2026-12-22", 3),
  cls(1, "2026-12-01", 1),
  cls(9, "2026-12-15", null, 2),
  cls(2, "2026-12-08", 2),
];

describe("defaultAttendanceClass", () => {
  it("첫 수업 전에는 고를 수업이 없다", () => {
    expect(defaultAttendanceClass(classes, "2026-11-30")).toBeUndefined();
  });

  it("수업 당일부터 다음 수업 전날까지 그 주차를 고른다", () => {
    expect(defaultAttendanceClass(classes, "2026-12-01")?.id).toBe(1);
    expect(defaultAttendanceClass(classes, "2026-12-07")?.id).toBe(1);
    expect(defaultAttendanceClass(classes, "2026-12-08")?.id).toBe(2);
  });

  it("휴강일은 건너뛰고 직전 정규 수업을 고른다", () => {
    expect(defaultAttendanceClass(classes, "2026-12-15")?.id).toBe(2);
    expect(defaultAttendanceClass(classes, "2026-12-21")?.id).toBe(2);
  });

  it("마지막 수업 뒤에는 마지막 수업을 고른다", () => {
    expect(defaultAttendanceClass(classes, "2027-01-10")?.id).toBe(3);
  });
});

describe("attendableClasses", () => {
  it("오늘까지의 정규 수업만 날짜순으로 준다", () => {
    expect(attendableClasses(classes, "2026-12-16").map((c) => c.id)).toEqual([
      1, 2,
    ]);
  });
});

describe("firstRegularClass / attendanceClassLabel", () => {
  it("첫 정규 수업과 칩 이름", () => {
    expect(firstRegularClass(classes)?.id).toBe(1);
    expect(attendanceClassLabel(cls(1, "2026-12-01", 1))).toBe("1주차");
    expect(attendanceClassLabel(cls(5, "2026-12-29", null))).toBe("12-29");
  });
});

describe("sortStudentsByName / mergeAttendanceResponse", () => {
  const student = (userId: string, userName: string, attended = false) => ({
    userId,
    userName,
    attended,
    attendCount: attended ? 1 : 0,
  });
  const rosterOf = (
    students: ReturnType<typeof student>[],
    totalClassCount = 3,
  ) => ({
    classId: 1,
    cohortId: 1,
    classNum: 1,
    classDate: "2026-12-01",
    classStatus: 1,
    totalClassCount,
    students,
  });

  it("이름 가나다순으로 고정한다", () => {
    expect(
      sortStudentsByName([
        student("1", "최성도"),
        student("2", "김성도"),
        student("3", "박성도"),
      ]).map((s) => s.userName),
    ).toEqual(["김성도", "박성도", "최성도"]);
  });

  it("저장한 사람 줄만 응답으로 바꾸고 다른 줄은 지금 값을 지킨다", () => {
    const current = rosterOf([
      student("a", "김가"),
      student("b", "이나", true),
    ]);
    // a 저장 응답은 b 저장 전에 만들어져 b 가 아직 미출석이다
    const response = rosterOf(
      [student("a", "김가", true), student("b", "이나")],
      4,
    );
    const merged = mergeAttendanceResponse(current, response, "a");
    expect(merged.students.map((s) => s.attended)).toEqual([true, true]);
    expect(merged.totalClassCount).toBe(4);
  });

  it("지금 출석부가 없으면 응답을 그대로 쓴다", () => {
    const response = rosterOf([student("a", "김가", true)]);
    expect(mergeAttendanceResponse(undefined, response, "a")).toBe(response);
  });
});
