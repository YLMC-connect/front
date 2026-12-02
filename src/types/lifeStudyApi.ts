/** 삶공부 API DTO */

export interface LifeStudyDto {
  id: number;
  name: string;
  studyContent?: string | null;
  weekCount: number;
  teamLeader?: string | null;
  bookName?: string | null;
  studyTarget?: string | null;
  eligibility?: string | null;
  required?: boolean;
  officialMokja?: boolean;
}

export interface LifeStudyCohortDto {
  id: number;
  lifeStudyId: number;
  lifeStudyName: string;
  studyContent?: string | null;
  cohortNumber?: number | null;
  weekCount: number;
  yoil?: number | null;
  userNum?: number | null;
  appliedCount?: number | null;
  instructor?: string | null;
  teamLeaderName?: string | null;
  bookName?: string | null;
  studyTarget?: string | null;
  eligibility?: string | null;
  studyPlace?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  lifeStudyDate?: string | null;
  status?: string | null;
  required?: boolean;
  officialMokja?: boolean;
}

export interface LifeStudyMyCompletion {
  lifeStudyId: number;
  lifeStudyName: string | null;
  cohortId: number;
  cohortNumber: number | null;
  attendCount: number | null;
  totalClassCount: number | null;
  completedAt: string | null;
}

export interface LifeStudyLessonDto {
  id: number;
  lessonName: string;
  orderNum: number;
}

export interface LifeStudyCohortDetailDto extends LifeStudyCohortDto {
  applied: boolean;
  /** 출석 관리 권한 (ADMIN / MANAGER_LIFESTUDY / 해당 기수 팀장). 서버가 판단한다. */
  canManageAttendance: boolean;
  lessons: LifeStudyLessonDto[];
}

/** 기수 수업일 한 칸. `GET /api/life-study/cohorts/{cohortId}/classes` 의 `classes[]` */
export interface LifeStudyClassDto {
  id: number;
  /** 정규 수업 차수(1..N). 휴강은 null */
  classNum: number | null;
  /** YYYY-MM-DD */
  classDate: string;
  /** 1: 정규수업, 2: 휴강 */
  classStatus: number;
  attendCount: number;
}

/** 수업일 출석부. `GET|PUT /api/life-study/classes/{classId}/attendance*` */
export interface LifeStudyAttendanceRosterDto {
  classId: number;
  cohortId: number;
  classNum: number | null;
  classDate: string;
  classStatus: number;
  totalClassCount: number;
  students: LifeStudyAttendanceStudentDto[];
}

export interface LifeStudyAttendanceStudentDto {
  userId: string;
  userName: string;
  attended: boolean;
  attendCount: number;
}

/** 세 필드 모두 선택(빈 바디 `{}` 가능). 앱 신청 화면은 보내지 않는다. */
export interface LifeStudyAttendRequest {
  userYear?: string;
  userFaithYears?: string;
  userPart?: string;
}
