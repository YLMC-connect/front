import {
  buildManagedCohorts,
  readLifeStudyAttendanceRoster,
  readLifeStudyClasses,
  tryReadLifeStudyCohortDetail,
} from "../lifeStudyMapper";

describe("삶공부 출석 매핑", () => {
  let warn: jest.SpyInstance;
  beforeEach(() => {
    warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => warn.mockRestore());

  const cohort = {
    id: 7,
    lifeStudyId: 2,
    lifeStudyName: "로마서",
    cohortNumber: 3,
    weekCount: 8,
    yoil: 3,
    userNum: 20,
    appliedCount: 12,
    lifeStudyDate: "2026-12-02",
  };

  it("기수 상세의 출석 관리 권한은 true 일 때만 true", () => {
    expect(
      tryReadLifeStudyCohortDetail({ ...cohort, canManageAttendance: true })
        ?.canManageAttendance,
    ).toBe(true);
    expect(tryReadLifeStudyCohortDetail(cohort)?.canManageAttendance).toBe(
      false,
    );
  });

  it("담당 기수를 과정 모델로 바꾼다", () => {
    expect(buildManagedCohorts([cohort])).toEqual([
      expect.objectContaining({
        id: "2",
        cohortId: "7",
        cohortNumber: 3,
        title: "로마서",
        capacity: 20,
        enrolledCount: 12,
      }),
    ]);
    expect(buildManagedCohorts(null)).toEqual([]);
  });

  it("수업일 목록에서 형식이 틀린 칸만 버린다", () => {
    expect(
      readLifeStudyClasses({
        cohortId: 7,
        classes: [
          { id: 1, classNum: 1, classDate: "2026-12-02", classStatus: 1 },
          { id: 2, classNum: null, classDate: "2026-12-09", classStatus: 2 },
          { id: "x" },
        ],
      }),
    ).toEqual([
      {
        id: 1,
        classNum: 1,
        classDate: "2026-12-02",
        classStatus: 1,
        attendCount: 0,
      },
      {
        id: 2,
        classNum: null,
        classDate: "2026-12-09",
        classStatus: 2,
        attendCount: 0,
      },
    ]);
    expect(readLifeStudyClasses(null)).toEqual([]);
  });

  it("출석부를 읽는다", () => {
    const roster = readLifeStudyAttendanceRoster({
      classId: 1,
      cohortId: 7,
      classNum: 1,
      classDate: "2026-12-02",
      classStatus: 1,
      totalClassCount: 8,
      students: [
        { userId: "a", userName: "김가", attended: true, attendCount: 1 },
        { userId: "b", userName: "이나", attended: false, attendCount: 0 },
        { userName: "아이디 없음" },
      ],
    });
    expect(roster?.students.map((s) => [s.userId, s.attended])).toEqual([
      ["a", true],
      ["b", false],
    ]);
    expect(roster?.totalClassCount).toBe(8);
    expect(readLifeStudyAttendanceRoster({ students: [] })).toBeNull();
  });
});
