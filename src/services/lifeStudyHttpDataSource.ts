import { apiClient, type ApiRequestOptions } from "../lib/apiClient";
import type { LifeStudyStatus } from "../types/lifeStudy";
import type { LifeStudyAttendRequest } from "../types/lifeStudyApi";
import {
  buildManagedCohorts,
  buildLifeStudyCourses,
  buildLifeStudyHistories,
  buildLifeStudyOverview,
  tryReadLifeStudyCohortDetail,
  readLifeStudyAttendanceRoster,
  readLifeStudyClasses,
  tryReadLifeStudyCourseLessons,
} from "./lifeStudyMapper";

type LifeStudyApiClient = {
  request<T>(path: string, options?: ApiRequestOptions): Promise<T | null>;
};

export function createHttpLifeStudyDataSource({
  client = apiClient,
}: {
  client?: LifeStudyApiClient;
} = {}) {
  return {
    async getOverview() {
      const [studiesRes, cohortsRes, completionsRes] = await Promise.allSettled(
        [
          client.request<unknown>("/api/life-study"),
          client.request<unknown>("/api/life-study/cohorts"),
          client.request<unknown>("/api/life-study/completions"),
        ],
      );

      // 과정과 기수를 모두 못 받았으면 빈 화면이 아니라 오류로 알린다. 하나만 실패하면 받은 것은 그린다.
      if (
        studiesRes.status === "rejected" &&
        cohortsRes.status === "rejected"
      ) {
        throw studiesRes.reason;
      }

      const lifeStudies =
        studiesRes.status === "fulfilled" ? studiesRes.value : null;
      const cohorts =
        cohortsRes.status === "fulfilled" ? cohortsRes.value : null;
      const completions =
        completionsRes.status === "fulfilled" ? completionsRes.value : null;

      return {
        ...buildLifeStudyOverview({ lifeStudies, cohorts, completions }),
        ...(cohortsRes.status === "rejected"
          ? { openCoursesFailed: true }
          : null),
        ...(studiesRes.status === "rejected" ? { coursesFailed: true } : null),
      };
    },

    async getCourses(filter: LifeStudyStatus = "all") {
      const [studiesRes, completionsRes] = await Promise.allSettled([
        client.request<unknown>("/api/life-study"),
        client.request<unknown>("/api/life-study/completions"),
      ]);

      const lifeStudies =
        studiesRes.status === "fulfilled" ? studiesRes.value : null;
      const completions =
        completionsRes.status === "fulfilled" ? completionsRes.value : null;

      const mapped =
        lifeStudies != null
          ? buildLifeStudyCourses(lifeStudies)
          : buildLifeStudyCourses(completions);

      if (filter === "all") return mapped;
      return mapped.filter((course) => course.status === filter);
    },

    async getMyCompletions() {
      const data = await client.request<unknown>("/api/life-study/completions");
      return buildLifeStudyHistories(data);
    },

    async getCohortDetail(cohortId: string | number) {
      const data = await client.request<unknown>(
        `/api/life-study/cohorts/${cohortId}`,
      );
      return tryReadLifeStudyCohortDetail(data);
    },

    async getCourseLessons(courseId: string | number) {
      const data = await client.request<unknown>(`/api/life-study/${courseId}`);
      return tryReadLifeStudyCourseLessons(data);
    },

    /** 내가 팀장인 진행 중 기수 */
    async getManagedCohorts() {
      const data = await client.request<unknown>(
        "/api/life-study/cohorts/managed",
      );
      return buildManagedCohorts(data);
    },

    /** 기수 수업일 목록 (출석 관리 권한 필요, LST012) */
    async getClasses(cohortId: string | number) {
      const data = await client.request<unknown>(
        `/api/life-study/cohorts/${cohortId}/classes`,
      );
      return readLifeStudyClasses(data);
    },

    /** 수업일 출석부 */
    async getAttendanceRoster(classId: string | number) {
      const data = await client.request<unknown>(
        `/api/life-study/classes/${classId}/attendance`,
      );
      return readLifeStudyAttendanceRoster(data);
    },

    /** 한 명 출석/출석 취소. 서버가 바뀐 출석부 전체를 돌려준다. */
    async setAttendance(
      classId: string | number,
      input: { userId: string; attended: boolean },
    ) {
      const data = await client.request<unknown>(
        `/api/life-study/classes/${classId}/attendance/user`,
        { method: "PUT", body: JSON.stringify(input) },
      );
      const roster = readLifeStudyAttendanceRoster(data);
      if (!roster) {
        throw new Error("출석 처리 결과를 확인할 수 없습니다.");
      }
      return roster;
    },

    async applyCohort(
      cohortId: string | number,
      input: LifeStudyAttendRequest,
    ) {
      const data = await client.request<number>(
        `/api/life-study/cohorts/${cohortId}/attend`,
        {
          method: "POST",
          body: JSON.stringify(input),
        },
      );
      if (data == null) {
        throw new Error("수강신청 처리 결과를 확인할 수 없습니다.");
      }
      return data;
    },
  };
}

export const httpLifeStudyDataSource = createHttpLifeStudyDataSource();
