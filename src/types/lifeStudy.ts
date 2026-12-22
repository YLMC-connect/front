import type { Member } from "./common";

export type LifeStudyStatus = "all" | "upcoming" | "ongoing" | "completed";

export interface LifeStudyCourse {
  id: string;
  title: string;
  description: string;
  instructor: Member;
  schedule: string;
  location: string;
  status: Exclude<LifeStudyStatus, "all">;
  sessions: number;
  currentSession: number;
  capacity: number;
  enrolledCount: number;
  isEnrolled: boolean;
  isCompleted: boolean;
  curriculum: string[];
}

export interface LifeStudyHistory {
  id: string;
  courseId: string;
  title: string;
  enrolledAt: string;
  completedSessions: number;
  completedAt?: string;
  certificateIssued: boolean;
}

export type LifeStudyCourseKind = "required" | "optional";
export type LifeStudyOverviewStatus = "completed" | "recommended" | "pending";

export interface LifeStudyOverviewCourse {
  id: string;
  cohortId?: string;
  cohortNumber?: number;
  title: string;
  kind: LifeStudyCourseKind;
  weekCount: number;
  instructorName: string;
  teamLeaderName?: string;
  bookName?: string;
  summary: string;
  applicationPeriod?: string;
  /** 신청 마감일(기수 `endDate`, YYYY-MM-DD). */
  applicationEndDate?: string;
  /** 수업 요일(기수 `yoil`). */
  yoil?: number;
  lifeStudyDate?: string;
  studyPlace?: string;
  eligibility?: string;
  capacity?: number;
  enrolledCount?: number;
  status?: LifeStudyOverviewStatus;
  target?: string;
}

export interface LifeStudyPathOverview {
  completedRequired: number;
  totalRequired: number;
  nextRecommendation: string;
  eligibility: string;
}

export interface LifeStudyOverview {
  path: LifeStudyPathOverview;
  openCourses: readonly LifeStudyOverviewCourse[];
  courses: readonly LifeStudyOverviewCourse[];
  /** 모집 중인 기수를 못 받았다. 비어 있어도 "신청 가능한 과정이 없어요"라고 하지 않는다. */
  openCoursesFailed?: boolean;
  /** 전체 과정을 못 받았다. */
  coursesFailed?: boolean;
}
