import { apiClient, type ApiRequestOptions } from "../lib/apiClient";
import type {
  PrayerAnswerRequest,
  PrayerApplicationCreateRequest,
  PrayerTopicWriteRequest,
} from "../types/prayerApi";
import {
  buildPrayerOpenRooms,
  buildPrayerOverview,
  readPrayerAnswerPage,
  readPrayerApplications,
  readPrayerCategories,
  readPrayerCohorts,
  readPrayerCohortStatus,
  readPrayerHistory,
  readPrayerTopicBoard,
  readPrayerTopics,
  requireCreatedId,
  requirePrayerCohortStatus,
} from "./prayerMapper";

type PrayerApiClient = {
  request<T>(path: string, options?: ApiRequestOptions): Promise<T | null>;
};

export function createHttpPrayerDataSource({
  client = apiClient,
}: {
  client?: PrayerApiClient;
} = {}) {
  return {
    async getOverview() {
      const [cohortsRes, topicsRes, applicationsRes] = await Promise.allSettled(
        [
          client.request("/api/prayer/cohorts/my"),
          client.request("/api/prayer/topics/my"),
          client.request("/api/prayer/applications/my"),
        ],
      );

      // 모두 실패했으면 빈 화면이 아니라 오류로 알린다. 일부만 실패하면 받은 것은 그린다.
      if (
        cohortsRes.status === "rejected" &&
        topicsRes.status === "rejected" &&
        applicationsRes.status === "rejected"
      ) {
        throw cohortsRes.reason;
      }

      const myCohorts =
        cohortsRes.status === "fulfilled" && cohortsRes.value != null
          ? readPrayerCohorts(cohortsRes.value)
          : [];
      const topics =
        topicsRes.status === "fulfilled" && topicsRes.value != null
          ? readPrayerTopics(topicsRes.value)
          : [];

      const applications =
        applicationsRes.status === "fulfilled" && applicationsRes.value != null
          ? readPrayerApplications(applicationsRes.value)
          : [];

      const roomsFailed =
        cohortsRes.status === "rejected" ||
        applicationsRes.status === "rejected";
      return {
        ...buildPrayerOverview(myCohorts, topics, applications),
        ...(roomsFailed ? { roomsFailed } : null),
        ...(topicsRes.status === "rejected" ? { requestsFailed: true } : null),
      };
    },

    async getOpenCohorts() {
      return buildPrayerOpenRooms(
        readPrayerCohorts(await client.request("/api/prayer/cohorts/open")),
      );
    },

    async getCohortStatus(cohortId: string) {
      return readPrayerCohortStatus(
        await client.request(`/api/prayer/cohorts/${cohortId}/status`),
      );
    },

    async completeCohort(cohortId: string) {
      return requirePrayerCohortStatus(
        await client.request(`/api/prayer/cohorts/${cohortId}/completion`, {
          method: "POST",
        }),
      );
    },

    async cancelCohortCompletion(cohortId: string) {
      return requirePrayerCohortStatus(
        await client.request(`/api/prayer/cohorts/${cohortId}/completion`, {
          method: "DELETE",
        }),
      );
    },

    async createApplication(input: PrayerApplicationCreateRequest) {
      const body: Record<string, unknown> = {
        yoil: input.yoil,
        timeSlot: input.timeSlot,
      };
      if (input.applicantName !== undefined) {
        body.applicantName = input.applicantName;
      }
      if (input.applicantPhone !== undefined) {
        body.applicantPhone = input.applicantPhone;
      }
      if (input.applyMemo !== undefined) body.applyMemo = input.applyMemo;
      return requireCreatedId(
        await client.request("/api/prayer/applications", {
          method: "POST",
          body: JSON.stringify(body),
        }),
      );
    },

    async cancelApplication(applicationId: string) {
      await client.request(`/api/prayer/applications/${applicationId}`, {
        method: "DELETE",
      });
    },

    async getMyHistory() {
      return readPrayerHistory(await client.request("/api/prayer/me/history"));
    },

    async getCategories() {
      return readPrayerCategories(
        await client.request("/api/prayer/categories"),
      );
    },

    async getTopicBoard() {
      return readPrayerTopicBoard(
        await client.request("/api/prayer/topics/board"),
      );
    },

    async getMyTopics() {
      return readPrayerTopics(await client.request("/api/prayer/topics/my"));
    },

    async getAnswerPage({
      lastId,
      size = 20,
    }: { lastId?: number; size?: number } = {}) {
      const query = new URLSearchParams({ size: String(size) });
      if (lastId != null) query.set("lastId", String(lastId));
      return readPrayerAnswerPage(
        await client.request(`/api/prayer/topics/answers?${query}`),
      );
    },

    async createTopic(input: PrayerTopicWriteRequest) {
      return requireCreatedId(
        await client.request("/api/prayer/topics", {
          method: "POST",
          body: JSON.stringify({
            categoryId: input.categoryId,
            title: input.title,
            content: input.content,
            anonymous: input.anonymous,
          }),
        }),
      );
    },

    async requestTopicAnswer(topicId: string, input: PrayerAnswerRequest) {
      await client.request(`/api/prayer/topics/${topicId}/answer-request`, {
        method: "POST",
        body: JSON.stringify({ answerContent: input.answerContent }),
      });
    },
  };
}

export const httpPrayerDataSource = createHttpPrayerDataSource();
