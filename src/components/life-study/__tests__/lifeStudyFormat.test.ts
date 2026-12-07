import {
  daysUntil,
  deadlineLabel,
  nextClassInfo,
  weekProgress,
  buildMyLifeStudySections,
  courseLastClassDate,
  coursePeopleLine,
  coursePeriodLabel,
  courseScheduleLabel,
  courseWeeklyLabel,
  formatMonthDay,
  formatPeriod,
  seatsLeft,
  yoilLabel,
} from "../lifeStudyFormat";

const course = {
  id: "1",
  title: "생명의 삶",
  kind: "required" as const,
  weekCount: 13,
  instructorName: "박귀원",
  summary: "",
};

describe("lifeStudyFormat", () => {
  it("formats dates, periods and weekdays", () => {
    expect(formatMonthDay("2026-06-14")).toBe("06.14");
    expect(formatMonthDay("6월")).toBeUndefined();
    expect(formatPeriod("2026-06-01 ~ 2026-06-14")).toBe("06.01 ~ 06.14");
    expect(yoilLabel(0)).toBe("일요일");
    expect(yoilLabel(3)).toBe("수요일");
    expect(yoilLabel(7)).toBeUndefined();
  });

  it("builds the schedule only from known values", () => {
    expect(
      courseScheduleLabel({ ...course, lifeStudyDate: "2026-06-17", yoil: 3 }),
    ).toBe("06.17 개강 · 수요일");
    expect(courseScheduleLabel(course)).toBe("");
  });

  it("builds weekly label, period with computed last class and people line", () => {
    const cohort = {
      ...course,
      weekCount: 12,
      yoil: 6,
      lifeStudyDate: "2026-11-14",
    };
    expect(courseWeeklyLabel(cohort)).toBe("매주 토 · 12주");
    // 마지막 수업일 = 개강일 + 11주(연도를 넘어도)
    expect(courseLastClassDate(cohort)).toBe("2027-01-30");
    expect(coursePeriodLabel(cohort)).toBe("11.14 ~ 01.30");
    expect(coursePeriodLabel({ ...cohort, weekCount: 0 })).toBe("11.14 개강");
    expect(coursePeriodLabel(course)).toBeUndefined();
    expect(
      coursePeopleLine({
        ...course,
        instructorName: "장인욱",
        teamLeaderName: "장인욱",
      }),
    ).toBe("강사·팀장 장인욱");
    expect(
      coursePeopleLine({
        ...course,
        instructorName: "김강사",
        teamLeaderName: "이팀장",
      }),
    ).toBe("강사 김강사 · 팀장 이팀장");
  });

  it("counts seats left and never goes below zero", () => {
    expect(seatsLeft({ ...course, capacity: 24, enrolledCount: 18 })).toBe(6);
    expect(seatsLeft({ ...course, capacity: 10, enrolledCount: 12 })).toBe(0);
    expect(seatsLeft(course)).toBeUndefined();
  });

  it("drops empty my-course sections", () => {
    const sections = buildMyLifeStudySections({
      completionCount: 0,
      applications: [],
      ongoing: [
        {
          cohortId: 3,
          lifeStudyId: 2,
          name: "새가족의 삶",
          cohortNumber: 5,
          period: "06.01 ~ 08.31",
          progress: null,
          week: null,
          status: null,
          nextClass: null,
          attendCount: null,
          totalClassCount: null,
        },
      ],
      completed: [],
    });
    expect(sections).toEqual([
      {
        key: "ongoing",
        title: "수강 중",
        rows: [
          {
            key: "ongoing-3",
            courseId: "2",
            cohortId: "3",
            name: "새가족의 삶",
            cohort: "5기",
            // 진도·다음 수업을 모르면 기간만
            progress: undefined,
            week: undefined,
            period: "06.01 ~ 08.31",
            nextClass: undefined,
            attendance: undefined,
          },
        ],
      },
    ]);
  });

  it("shows progress, next class and attendance of an ongoing course", () => {
    const [ongoing] = buildMyLifeStudySections({
      completionCount: 0,
      applications: [],
      ongoing: [
        {
          cohortId: 1,
          lifeStudyId: 1,
          name: "생명의 삶",
          cohortNumber: 5,
          period: "2026.07",
          progress: 31,
          week: "4/13주차",
          status: "수강 중",
          nextClass: "다음 수업 2026-06-24",
          attendCount: 4,
          totalClassCount: 13,
        },
      ],
      completed: [],
    });
    expect(ongoing?.rows[0]).toMatchObject({
      cohort: "5기",
      progress: 31,
      week: "4/13주차",
      period: "2026.07",
      nextClass: "다음 수업 2026-06-24",
      attendance: "출석 4 / 13회",
    });
  });

  it("orders sections ongoing → applications → completed", () => {
    const sections = buildMyLifeStudySections({
      completionCount: 1,
      applications: [
        {
          cohortId: 9,
          lifeStudyId: 4,
          name: "새가족의 삶",
          cohortNumber: 3,
          startDate: "2026-07-08",
          status: "신청 접수",
          description: "관리자 확인 후 수강 여부가 확정됩니다",
          appliedAt: null,
        },
      ],
      ongoing: [
        {
          cohortId: 1,
          lifeStudyId: 1,
          name: "생명의 삶",
          cohortNumber: 5,
          period: null,
          progress: null,
          week: "4/13주차",
          status: null,
          nextClass: null,
          attendCount: 0,
          totalClassCount: 0,
        },
      ],
      completed: [
        {
          lifeStudyId: 2,
          name: "말씀통독의 삶",
          cohortId: 3,
          cohortNumber: 1,
          status: "완료",
          completedAt: "2026-02-15",
          attendCount: 12,
          totalClassCount: 13,
        },
      ],
    });
    expect(sections.map((section) => section.key)).toEqual([
      "ongoing",
      "applications",
      "completed",
    ]);
    // 진도율이 없으면 주차("4/13주차")로 구하고, 정규 수업 수가 0 이면 출석은 뺀다
    expect(sections[0]?.rows[0]).toMatchObject({
      progress: (4 / 13) * 100,
      week: "4/13주차",
      attendance: undefined,
    });
    expect(sections[1]?.rows[0]).toMatchObject({
      cohort: "3기",
      start: "07.08 개강",
      note: "관리자 확인 후 수강 여부가 확정됩니다",
    });
    expect(sections[2]?.rows[0]).toMatchObject({
      completedAt: "2026.02.15",
      attendance: "출석 12 / 13회",
    });
  });

  it("counts days to a deadline and labels it as D-day", () => {
    const today = new Date(2026, 11, 8);
    expect(daysUntil("2026-12-13", today)).toBe(5);
    expect(deadlineLabel("2026-12-13", today)).toBe("D-5 마감");
    expect(deadlineLabel("2026-12-08", today)).toBe("오늘 마감");
    expect(deadlineLabel("2026-07-05", today)).toBe("07.05 마감");
    expect(deadlineLabel(undefined, today)).toBeUndefined();
  });

  it("reads the next class date and the current week", () => {
    const today = new Date(2026, 11, 8);
    expect(nextClassInfo("2026-12-12", today)).toEqual({
      label: "다음 수업 12.12 (토)",
      dday: "D-4",
    });
    expect(nextClassInfo("2026-12-08", today)?.dday).toBe("오늘");
    expect(nextClassInfo("휴강", today)).toEqual({ label: "휴강" });
    expect(weekProgress("4/12주차")).toEqual({ current: 4, total: 12 });
    expect(weekProgress("5주차")).toBeUndefined();
  });
});
