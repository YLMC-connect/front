import { ApiError } from "../lib/apiClient";
import { httpGroupDataSource } from "./groupHttpDataSource";
import type {
  GroupCategoryOption,
  GroupDetail,
  GroupNoticeInput,
  GroupNoticeTarget,
  GroupNoticeUpdateInput,
  GroupOverview,
  GroupInput,
  GroupManagerCandidate,
  GroupUpdateInput,
  GroupStatusUpdateInput,
  GroupKickMemberInput,
  GroupMemberStatusInput,
  GroupTransferLeaderInput,
} from "../types/group";

export interface GroupOverviewPage {
  groups: GroupOverview["groups"];
  services: GroupOverview["services"];
  /** 내 모임 탭은 페이지에 실린 목록이 아니라 `/my` 전체 결과를 쓴다. */
  myGroups: GroupOverview["groups"];
  /** 내가 열거나 신청한 봉사(승인 전·반려 포함). */
  myServices: GroupOverview["groups"];
  hasNext: boolean;
  nextCursor?: number | null;
}

export type GroupListKind = "group" | "service";

/** 카테고리·검색어로 거른 소모임 또는 봉사 목록 한 쪽. 찾지 않은 종류는 빈 배열이다. */
export interface GroupFilteredPage {
  groups: GroupOverview["groups"];
  services: GroupOverview["services"];
  hasNext: boolean;
  nextCursor?: number | null;
}

export interface GroupFilteredPageParams {
  kind: GroupListKind;
  lastId?: number | null;
  size?: number;
  category?: string;
  /** 제목·내용에서 찾을 말. */
  keyword?: string;
}

export interface GroupDataSource {
  getOverviewPage(params?: {
    lastId?: number | null;
    size?: number;
  }): Promise<GroupOverviewPage>;
  getFilteredPage(params: GroupFilteredPageParams): Promise<GroupFilteredPage>;
  getDetail(id: string): Promise<GroupDetail>;
  /** 사용 중인 소모임 카테고리(노출 순서). */
  getCategories(): Promise<GroupCategoryOption[]>;
  /** 희망 담당자 후보. 이름 전체로 찾고 서버가 최대 20건을 준다. */
  searchManagerCandidates(name: string): Promise<GroupManagerCandidate[]>;
  createGroup(input: GroupInput): Promise<GroupDetail>;
  updateGroup(input: GroupUpdateInput): Promise<GroupDetail>;
  deleteGroup(id: string): Promise<void>;
  kickMember(input: GroupKickMemberInput): Promise<void>;
  updateMemberStatus(input: GroupMemberStatusInput): Promise<void>;
  transferLeader(input: GroupTransferLeaderInput): Promise<void>;
  updateGroupStatus(input: GroupStatusUpdateInput): Promise<GroupDetail>;
  joinGroup(id: string): Promise<GroupDetail>;
  leaveGroup(id: string): Promise<GroupDetail>;
  /** 승인 대기 중인 내 가입 신청 취소. */
  cancelApplication(id: string): Promise<GroupDetail>;
  createNotice(
    input: GroupNoticeInput,
  ): Promise<GroupDetail["notices"][number]>;
  updateNotice(
    input: GroupNoticeUpdateInput,
  ): Promise<GroupDetail["notices"][number]>;
  deleteNotice(input: GroupNoticeTarget): Promise<void>;
}

function normalizeNoticeInput<T extends GroupNoticeInput>(input: T): T {
  const title = input.title.trim();
  const content = input.content.trim();
  if (!title) throw new Error("공지 제목을 입력해주세요.");
  if (!content) throw new Error("공지 내용을 입력해주세요.");
  if (title.length > 30) throw new Error("공지 제목은 30자 이하입니다.");
  if (content.length > 500) throw new Error("공지 내용은 500자 이하입니다.");
  return { ...input, title, content };
}

/** 요청이 `alreadyCodes` 로 거절되면(이미 그 상태) 실패로 보지 않고 지금 상세를 받는다. */
async function orCurrentDetail(
  dataSource: GroupDataSource,
  id: string,
  alreadyCodes: readonly string[],
  run: () => Promise<GroupDetail>,
) {
  try {
    return await run();
  } catch (error) {
    if (error instanceof ApiError && alreadyCodes.includes(error.code ?? "")) {
      return dataSource.getDetail(id);
    }
    throw error;
  }
}

/**
 * 서버는 정원이 찼을 때 전용 코드 없이 공통 오류(COMMON002)로 답한다. 그때만 상세를 다시 보고,
 * 정말 자리가 없으면 이유를 알 수 있는 문구로 바꾼다. 아니면 받은 오류를 그대로 넘긴다.
 */
async function explainFullGroup(
  dataSource: GroupDataSource,
  id: string,
  error: unknown,
): Promise<never> {
  if (error instanceof ApiError && error.code === "COMMON002") {
    const detail = await dataSource.getDetail(id).catch(() => null);
    if (detail && detail.currentMembers >= detail.maxMembers) {
      throw new Error("자리가 모두 찼어요.");
    }
  }
  throw error;
}

export function createGroupService(dataSource: GroupDataSource) {
  return {
    fetchOverviewPage: (params?: { lastId?: number | null; size?: number }) =>
      dataSource.getOverviewPage(params),
    fetchFilteredPage: (params: GroupFilteredPageParams) =>
      dataSource.getFilteredPage(params),
    fetchDetail: (id: string) => dataSource.getDetail(id),
    fetchCategories: () => dataSource.getCategories(),
    searchManagerCandidates: (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) throw new Error("이름을 입력해주세요.");
      return dataSource.searchManagerCandidates(trimmed);
    },
    createGroup: (input: GroupInput) => {
      const normalized = {
        ...input,
        name: input.name.trim(),
        description: input.description.trim(),
        schedule: input.schedule.trim(),
        location: input.location.trim(),
      };
      if (normalized.name.length < 2 || normalized.name.length > 20) {
        throw new Error("소모임명은 2~20자로 입력해주세요.");
      }
      if (
        normalized.description.length < 5 ||
        normalized.description.length > 200
      ) {
        throw new Error("설명은 5~200자로 입력해주세요.");
      }
      if (normalized.maxMembers < 2 || normalized.maxMembers > 100) {
        throw new Error("최대 인원은 2~100명으로 입력해주세요.");
      }
      return dataSource.createGroup(normalized);
    },
    updateGroup: (input: GroupUpdateInput) => {
      const normalized = {
        ...input,
        name: input.name.trim(),
        description: input.description.trim(),
        schedule: input.schedule.trim(),
        location: input.location.trim(),
      };
      if (normalized.name.length < 2 || normalized.name.length > 20) {
        throw new Error("소모임명은 2~20자로 입력해주세요.");
      }
      if (
        normalized.description.length < 5 ||
        normalized.description.length > 200
      ) {
        throw new Error("설명은 5~200자로 입력해주세요.");
      }
      if (normalized.maxMembers < 2 || normalized.maxMembers > 100) {
        throw new Error("최대 인원은 2~100명으로 입력해주세요.");
      }
      return dataSource.updateGroup(normalized);
    },
    deleteGroup: (id: string) => dataSource.deleteGroup(id),
    kickMember: (input: GroupKickMemberInput) => dataSource.kickMember(input),
    updateMemberStatus: (input: GroupMemberStatusInput) =>
      dataSource.updateMemberStatus(input),
    transferLeader: (input: GroupTransferLeaderInput) =>
      dataSource.transferLeader(input),
    updateGroupStatus: (input: GroupStatusUpdateInput) =>
      dataSource.updateGroupStatus(input),
    // 모집 중인지·이미 멤버인지·소모임장인지는 서버가 모두 막는다(COM006~009·014·016).
    // 미리 상세를 받아 보지 않고 바로 보내고, 이미 그 상태면 지금 상세를 돌려준다.
    joinGroup: (id: string) =>
      orCurrentDetail(dataSource, id, ["COM007", "COM014"], () =>
        dataSource.joinGroup(id),
      ).catch((error: unknown) => explainFullGroup(dataSource, id, error)),
    leaveGroup: (id: string) =>
      orCurrentDetail(dataSource, id, ["COM009"], () =>
        dataSource.leaveGroup(id),
      ),
    cancelApplication: (id: string) =>
      orCurrentDetail(dataSource, id, ["COM016"], () =>
        dataSource.cancelApplication(id),
      ),
    createNotice: (input: GroupNoticeInput) =>
      dataSource.createNotice(normalizeNoticeInput(input)),
    updateNotice: (input: GroupNoticeUpdateInput) =>
      dataSource.updateNotice(normalizeNoticeInput(input)),
    deleteNotice: (input: GroupNoticeTarget) => dataSource.deleteNotice(input),
  };
}

const groupService = createGroupService(httpGroupDataSource);

export const fetchGroupOverviewPage = groupService.fetchOverviewPage;
export const fetchGroupFilteredPage = groupService.fetchFilteredPage;
export const fetchGroupDetail = groupService.fetchDetail;
export const fetchGroupCategories = groupService.fetchCategories;
export const createGroup = groupService.createGroup;
export const searchGroupManagerCandidates =
  groupService.searchManagerCandidates;
export const updateGroup = groupService.updateGroup;
export const deleteGroup = groupService.deleteGroup;
export const kickGroupMember = groupService.kickMember;
export const updateGroupMemberStatus = groupService.updateMemberStatus;
export const transferGroupLeader = groupService.transferLeader;
export const updateGroupStatus = groupService.updateGroupStatus;
export const joinGroup = groupService.joinGroup;
export const leaveGroup = groupService.leaveGroup;
export const cancelGroupApplication = groupService.cancelApplication;
export const createGroupNotice = groupService.createNotice;
export const updateGroupNotice = groupService.updateNotice;
export const deleteGroupNotice = groupService.deleteNotice;
