import {
  attendableClasses,
  attendanceClassLabel,
  defaultAttendanceClass,
  firstRegularClass,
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
