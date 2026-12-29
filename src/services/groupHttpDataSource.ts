import { apiClient, type ApiRequestOptions } from "../lib/apiClient";
import { useAuthStore } from "../store/authStore";
import type { GroupDataSource, GroupFilteredPageParams } from "./groupService";
import type { GroupInput } from "../types/group";
import {
  mapCommunionDetail,
  mapCommunionMemberList,
  mapCommunionNotice,
  mapCommunionNoticeList,
  isApprovedGroupStatus,
  mapCommunionOverviewItem,
  mapCommunionServiceItem,
  mapManagerCandidates,
  readCommunionCategories,
  toCommunionStatus,
  toNoticePreview,
} from "./groupMapper";
import type {
  CommunionDetailDto,
  CommunionListResponseDto,
  CommunionManagerCandidateDto,
  CommunionMemberDto,
  CommunionNoticeDto,
} from "../types/groupApi";

type GroupApiClient = {
  request<T>(path: string, options?: ApiRequestOptions): Promise<T | null>;
};

function defaultCurrentUserId() {
  return useAuthStore.getState().currentUser?.id ?? null;
}

async function fetchCommunionPages(client: GroupApiClient, path: string) {
  const items: unknown[] = [];
  let lastId: number | undefined;
  for (let page = 0; page < 5; page += 1) {
    const query = new URLSearchParams({ size: "50" });
    if (lastId != null) query.set("lastId", String(lastId));
    const separator = path.includes("?") ? "&" : "?";
    const data = await client.request<CommunionListResponseDto>(
      `${path}${separator}${query.toString()}`,
    );
    items.push(...(data?.content ?? []));
    if (!data?.hasNext || data.nextCursor == null) break;
    lastId = data.nextCursor;
  }
  return items;
}

/** 희망 담당자: 회원이면 `desiredManagerId`, 직접 입력이면 `desiredManagerName`. 없으면 보내지 않는다. */
function desiredManagerBody(manager: GroupInput["desiredManager"]) {
  if (!manager) return {};
  if (manager.kind === "member") return { desiredManagerId: manager.userId };
  const name = manager.name.trim();
  return name ? { desiredManagerName: name } : {};
}

/** 공개 목록에 보일 소모임. 승인 전·반려된 모임은 뺀다. */
function mapPublicGroups(content: unknown[]) {
  return content.flatMap((item) => {
    const mapped = mapCommunionOverviewItem(item);
    return mapped && isApprovedGroupStatus(mapped.status) ? [mapped] : [];
  });
}

function mapServices(content: unknown[]) {
  return content.flatMap((item) => {
    const mapped = mapCommunionServiceItem(item);
    return mapped ? [mapped] : [];
  });
}

function optionalText(key: "schedule" | "location", value: string) {
  return value ? { [key]: value } : {};
}

export function createHttpGroupDataSource({
  client = apiClient,
  getCurrentUserId = defaultCurrentUserId,
}: {
  client?: GroupApiClient;
  getCurrentUserId?: () => string | null;
} = {}): GroupDataSource {
  const mapMembers = (
    members: CommunionMemberDto[] | null,
    leaderId: string | null,
  ) => mapCommunionMemberList(members ?? [], leaderId, getCurrentUserId());

  const getDetail = async (id: string) => {
    const [detail, notices, members] = await Promise.all([
      client.request<CommunionDetailDto>(`/api/communion/${id}`),
      client.request<CommunionNoticeDto[]>(`/api/communion/${id}/notices`),
      client.request<CommunionMemberDto[]>(`/api/communion/${id}/members`),
    ]);
    const leaderId =
      detail && typeof detail === "object" && "leaderId" in detail
        ? String(detail.leaderId ?? "")
        : "";
    return mapCommunionDetail(
      detail,
      mapCommunionNoticeList(notices ?? []),
      mapMembers(members, leaderId || null),
      getCurrentUserId(),
    );
  };

  return {
    async getOverviewPage({
      lastId,
      size = 20,
    }: {
      lastId?: number | null;
      size?: number;
    } = {}) {
      const query = new URLSearchParams({
        size: String(size),
        type: "SMALL_GROUP",
      });
      if (lastId != null) query.set("lastId", String(lastId));
      const [groupsData, services, myGroups, myServices] = await Promise.all([
        client.request<CommunionListResponseDto>(
          `/api/communion?${query.toString()}`,
        ),
        lastId == null
          ? fetchCommunionPages(client, "/api/communion?type=VOLUNTEER")
          : Promise.resolve([]),
        // 내 모임은 첫 쪽에서만 받는다(쪽마다 다시 받지 않는다).
        lastId == null
          ? fetchCommunionPages(client, "/api/communion/my?type=SMALL_GROUP")
          : Promise.resolve([]),
        lastId == null
          ? fetchCommunionPages(client, "/api/communion/my?type=VOLUNTEER")
          : Promise.resolve([]),
      ]);
      const mappedMyGroups = myGroups.flatMap((item) => {
        const mapped = mapCommunionOverviewItem(item);
        return mapped ? [mapped] : [];
      });
      // 승인 전·반려된 내 봉사는 봉사 목록에 없으므로 내 모임에서 보인다
      const pendingMyServices = myServices.flatMap((item) => {
        const mapped = mapCommunionOverviewItem(item);
        return mapped && !isApprovedGroupStatus(mapped.status) ? [mapped] : [];
      });
      return {
        groups: mapPublicGroups(groupsData?.content ?? []),
        services: mapServices(services),
        myGroups: [...mappedMyGroups, ...pendingMyServices],
        hasNext: Boolean(groupsData?.hasNext),
        nextCursor: groupsData?.nextCursor ?? null,
      };
    },

    async getFilteredPage({
      kind,
      lastId,
      size = 20,
      category,
      keyword,
    }: GroupFilteredPageParams) {
      const query = new URLSearchParams({
        size: String(size),
        type: kind === "service" ? "VOLUNTEER" : "SMALL_GROUP",
      });
      if (lastId != null) query.set("lastId", String(lastId));
      if (category) query.set("categoryCode", category);
      if (keyword) query.set("keyword", keyword);
      const data = await client.request<CommunionListResponseDto>(
        `/api/communion?${query.toString()}`,
      );
      const content = data?.content ?? [];
      return {
        groups: kind === "group" ? mapPublicGroups(content) : [],
        services: kind === "service" ? mapServices(content) : [],
        hasNext: Boolean(data?.hasNext),
        nextCursor: data?.nextCursor ?? null,
      };
    },

    getDetail,

    async getCategories() {
      const data = await client.request<unknown>("/api/communion/categories");
      return readCommunionCategories(data);
    },

    async searchManagerCandidates(name) {
      const query = new URLSearchParams({ name });
      const data = await client.request<CommunionManagerCandidateDto[]>(
        `/api/communion/manager-candidates?${query.toString()}`,
      );
      return mapManagerCandidates(data);
    },

    async createGroup(input) {
      const categoryCode = input.category.trim();
      if (!categoryCode) {
        throw new Error("카테고리를 골라주세요.");
      }
      const createdId = await client.request<number>("/api/communion", {
        method: "POST",
        body: JSON.stringify({
          type: input.kind === "service" ? "VOLUNTEER" : "SMALL_GROUP",
          title: input.name,
          content: input.description,
          categoryCode,
          maxParticipants: input.maxMembers,
          // 일정·장소는 선택이라 비어 있으면 보내지 않는다
          ...optionalText("schedule", input.schedule),
          ...optionalText("location", input.location),
          requiresApproval: input.requiresApproval,
          ...desiredManagerBody(input.desiredManager),
        }),
      });
      if (createdId == null) {
        throw new Error("소모임 개설 결과를 확인할 수 없습니다.");
      }
      return getDetail(String(createdId));
    },

    async updateGroup(input) {
      const categoryCode = input.category.trim();
      if (!categoryCode) {
        throw new Error("카테고리를 골라주세요.");
      }
      await client.request(`/api/communion/${input.groupId}`, {
        method: "PUT",
        body: JSON.stringify({
          title: input.name,
          content: input.description,
          categoryCode,
          maxParticipants: input.maxMembers,
          // 수정은 지운 값도 반영해야 해서 빈 글자 그대로 보낸다
          schedule: input.schedule,
          location: input.location,
          requiresApproval: input.requiresApproval,
        }),
      });
      return getDetail(input.groupId);
    },

    async deleteGroup(id) {
      await client.request(`/api/communion/${id}`, {
        method: "DELETE",
      });
    },

    async updateMemberStatus(input) {
      await client.request(
        `/api/communion/${input.groupId}/members/${input.targetUserId}/status`,
        {
          method: "PUT",
          body: JSON.stringify({
            status: input.status === "approved" ? "APPROVED" : "REJECTED",
          }),
        },
      );
    },

    async kickMember(input) {
      await client.request(
        `/api/communion/${input.groupId}/kick/${input.targetUserId}`,
        {
          method: "DELETE",
        },
      );
    },

    async transferLeader(input) {
      await client.request(`/api/communion/${input.groupId}/leader`, {
        method: "PUT",
        body: JSON.stringify({ newLeaderUserId: input.newLeaderUserId }),
      });
    },

    async updateGroupStatus(input) {
      await client.request(`/api/communion/${input.groupId}/status`, {
        method: "PUT",
        body: JSON.stringify({
          status: toCommunionStatus(input.status),
        }),
      });
      return getDetail(input.groupId);
    },

    async createNotice(input) {
      const createdId = await client.request<number>(
        `/api/communion/${input.groupId}/notices`,
        {
          method: "POST",
          body: JSON.stringify({
            title: input.title,
            content: input.content,
          }),
        },
      );
      if (createdId == null) {
        throw new Error("공지 등록 결과를 확인할 수 없습니다.");
      }
      return (
        mapCommunionNotice({
          id: createdId,
          title: input.title,
          content: input.content,
          createdAt: new Date().toISOString(),
        }) ?? {
          id: String(createdId),
          title: input.title,
          content: input.content,
          preview: toNoticePreview(input.content),
          createdAt: new Date().toISOString(),
          isEdited: false,
        }
      );
    },

    async updateNotice(input) {
      await client.request(
        `/api/communion/${input.groupId}/notices/${input.noticeId}`,
        {
          method: "PUT",
          body: JSON.stringify({
            title: input.title,
            content: input.content,
          }),
        },
      );
      const notices = mapCommunionNoticeList(
        (await client.request<CommunionNoticeDto[]>(
          `/api/communion/${input.groupId}/notices`,
        )) ?? [],
      );
      const updated = notices.find((notice) => notice.id === input.noticeId);
      if (!updated) {
        throw new Error("수정한 공지를 확인할 수 없습니다.");
      }
      return updated;
    },

    async deleteNotice(input) {
      await client.request(
        `/api/communion/${input.groupId}/notices/${input.noticeId}`,
        {
          method: "DELETE",
        },
      );
    },

    async joinGroup(id) {
      await client.request(`/api/communion/${id}/join`, { method: "POST" });
      return getDetail(id);
    },

    async cancelApplication(id) {
      await client.request(`/api/communion/${id}/apply`, {
        method: "DELETE",
      });
      return getDetail(id);
    },

    async leaveGroup(id) {
      await client.request(`/api/communion/${id}/leave`, {
        method: "DELETE",
      });
      return getDetail(id);
    },
  };
}

export const httpGroupDataSource = createHttpGroupDataSource();
