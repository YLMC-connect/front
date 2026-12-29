export const queryKeys = {
  home: {
    all: ["home"] as const,
    sermon: () => [...queryKeys.home.all, "sermon"] as const,
    dailyPrayer: () => [...queryKeys.home.all, "daily-prayer"] as const,
    dawn: () => [...queryKeys.home.all, "dawn", "http-v7"] as const,
    dawnLatest: () => [...queryKeys.home.dawn(), "latest"] as const,
    dawnDetail: (id: string) => [...queryKeys.home.dawn(), id] as const,
    dawnRecentIds: () => [...queryKeys.home.dawn(), "recent-ids"] as const,
  },
  schedule: {
    all: ["schedule"] as const,
    upcoming: (size: number) =>
      [...queryKeys.schedule.all, "upcoming", size] as const,
    month: (year: number, month: number) =>
      [...queryKeys.schedule.all, "month", year, month] as const,
  },
  market: {
    all: ["market"] as const,
    overview: () => [...queryKeys.market.all, "overview"] as const,
    /** 카테고리·검색어 조건마다 따로 두는 목록. overview 아래에 둬 함께 다시 읽힌다. */
    overviewList: (category?: string, keyword?: string) =>
      [
        ...queryKeys.market.overview(),
        category ?? "all",
        ...(keyword ? [keyword] : []),
      ] as const,
    categories: () => [...queryKeys.market.all, "categories"] as const,
    mine: (category?: string) =>
      category
        ? ([...queryKeys.market.all, "mine", category] as const)
        : ([...queryKeys.market.all, "mine"] as const),
    detail: (id: string) => [...queryKeys.market.all, "detail", id] as const,
  },
  group: {
    all: ["group"] as const,
    overview: () => [...queryKeys.group.all, "overview"] as const,
    /** 카테고리·검색어로 거른 목록. overview 를 다시 읽을 때 함께 읽히도록 그 아래에 둔다. */
    filteredLists: () => [...queryKeys.group.overview(), "filtered"] as const,
    filteredList: (kind: string, category?: string, keyword?: string) =>
      [
        ...queryKeys.group.filteredLists(),
        kind,
        category ?? "all",
        keyword ?? "",
      ] as const,
    categories: () => [...queryKeys.group.all, "categories"] as const,
    detail: (id: string) => [...queryKeys.group.all, "detail", id] as const,
  },
  lifeStudy: {
    all: ["lifeStudy"] as const,
    overview: () =>
      [...queryKeys.lifeStudy.all, "overview", "http-v3"] as const,
    cohortDetail: (cohortId: string) =>
      [...queryKeys.lifeStudy.all, "cohort", cohortId] as const,
    courseLessons: (courseId: string) =>
      [...queryKeys.lifeStudy.all, "courseLessons", courseId] as const,
    lists: () => [...queryKeys.lifeStudy.all, "list"] as const,
    list: (filter?: unknown) =>
      [...queryKeys.lifeStudy.lists(), filter ?? "all"] as const,
    myCompletions: () => [...queryKeys.lifeStudy.all, "myCompletions"] as const,
    managedCohorts: () =>
      [...queryKeys.lifeStudy.all, "managedCohorts"] as const,
    classes: (cohortId: string) =>
      [...queryKeys.lifeStudy.all, "classes", cohortId] as const,
    attendanceAll: () => [...queryKeys.lifeStudy.all, "attendance"] as const,
    attendance: (classId: string) =>
      [...queryKeys.lifeStudy.attendanceAll(), classId] as const,
  },
  prayer: {
    all: ["prayer"] as const,
    overview: () => [...queryKeys.prayer.all, "overview"] as const,
    cohortStatus: (cohortId: string) =>
      [...queryKeys.prayer.all, "cohort-status", cohortId] as const,
    myApplications: () => [...queryKeys.prayer.all, "my-applications"] as const,
    openCohorts: () => [...queryKeys.prayer.all, "open-cohorts"] as const,
    myHistory: () => [...queryKeys.prayer.all, "my-history"] as const,
    myTopics: () => [...queryKeys.prayer.all, "my-topics"] as const,
    topicBoard: () => [...queryKeys.prayer.all, "topic-board"] as const,
    answers: () => [...queryKeys.prayer.all, "answers"] as const,
    categories: () => [...queryKeys.prayer.all, "categories"] as const,
  },
  member: {
    all: ["member"] as const,
    me: () => [...queryKeys.member.all, "me"] as const,
  },
  mypage: {
    all: ["mypage"] as const,
    activity: () => [...queryKeys.mypage.all, "activity"] as const,
    activityList: (tab: "posts" | "comments" | "groups") =>
      [...queryKeys.mypage.activity(), tab] as const,
    /** 내 수강 내역. 삶공부 탭 "내 수강"과 마이페이지 수강 내역이 함께 쓴다. */
    lifeStudies: () => [...queryKeys.mypage.all, "life-studies"] as const,
  },
} as const;
