/** 서버 카테고리 코드(예: `HOBBY_CULTURE`). 목록 필터에서만 "all" 을 전체로 쓴다. */
export type GroupCategory = string;

/** `GET /api/communion/categories` 의 사용 중인 카테고리. 서버가 노출 순서대로 준다. */
export interface GroupCategoryOption {
  code: GroupCategory;
  name: string;
}

/** pending(승인대기)·rejected(반려)는 서버 승인 절차 상태. 소모임장이 바꿀 수 있는 건 open·closed 뿐이다. */
export type GroupStatus = "open" | "closed" | "pending" | "rejected";
export type GroupRecruitStatus = Extract<GroupStatus, "open" | "closed">;

export interface GroupInput {
  name: string;
  description: string;
  category: GroupCategory;
  maxMembers: number;
  /** 모임 일정. 선택(빈 글자 가능). */
  schedule: string;
  /** 모임 장소. 선택(빈 글자 가능). */
  location: string;
  /** 켜면 소모임장이 가입 신청을 승인해야 참여된다. */
  requiresApproval: boolean;
  coverImage?: string;
  /** 개설 종류. 없으면 소모임. */
  kind?: "group" | "service";
  /** 희망 담당자(선택). 개설할 때만 보낸다. */
  desiredManager?: GroupDesiredManager | null;
}

/** `GET /api/communion/manager-candidates?name=` 의 한 줄. 동명이인은 서버가 `홍길동B` 처럼 접미사를 붙인다. */
export interface GroupManagerCandidate {
  userId: string;
  userName: string;
  mokjangName: string;
}

/** 개설 폼의 희망 담당자: 회원을 골랐거나(`member`) 이름만 직접 입력했다(`name`). */
export type GroupDesiredManager =
  | ({ kind: "member" } & GroupManagerCandidate)
  | { kind: "name"; name: string };

export interface GroupUpdateInput {
  groupId: string;
  name: string;
  description: string;
  category: GroupCategory;
  maxMembers: number;
  schedule: string;
  location: string;
  requiresApproval: boolean;
}

export interface GroupStatusUpdateInput {
  groupId: string;
  status: GroupRecruitStatus;
}

export interface GroupKickMemberInput {
  groupId: string;
  targetUserId: string;
}

export interface GroupTransferLeaderInput {
  groupId: string;
  newLeaderUserId: string;
}

export interface GroupOverviewItem {
  id: string;
  name: string;
  description: string;
  category: GroupCategory;
  /** 목록 응답의 모임 일정. 없으면 빈 글자. */
  schedule: string;
  /** 목록 응답의 모임 장소. 없으면 빈 글자. */
  location: string;
  currentMembers: number;
  maxMembers: number;
  status: GroupStatus;
}

export interface GroupServiceOverviewItem {
  id: string;
  name: string;
  description: string;
  schedule: string;
  /** 없으면 빈 글자. */
  location: string;
  currentMembers: number;
  maxMembers: number;
  statusLabel: string;
  linkedGroupId: string;
}

export interface GroupOverview {
  groups: GroupOverviewItem[];
  services: GroupServiceOverviewItem[];
}

export interface GroupDetailNotice {
  id: string;
  title: string;
  content: string;
  preview: string;
  /** 서버 작성 시각 원본. 화면에서 formatRelativeTime 으로 그린다. */
  createdAt: string;
  isEdited: boolean;
}

export interface GroupNoticeInput {
  groupId: string;
  title: string;
  content: string;
}

export interface GroupNoticeUpdateInput extends GroupNoticeInput {
  noticeId: string;
}

export interface GroupNoticeTarget {
  groupId: string;
  noticeId: string;
}

export interface GroupDetail {
  id: string;
  /** 소모임·봉사 구분(서버 type). 봉사(service)는 일회성이라 상세 화면이 다르다. 없으면 소모임. */
  kind?: "group" | "service";
  name: string;
  description: string;
  /** 서버 카테고리 코드. 이름은 `groupCategoryName` 으로 서버 목록에서 찾는다. */
  category: GroupCategory;
  /** 없으면 빈 글자. */
  schedule: string;
  /** 없으면 빈 글자. */
  location: string;
  requiresApproval: boolean;
  currentMembers: number;
  maxMembers: number;
  status: GroupStatus;
  leaderName: string;
  isLeader: boolean;
  isJoined: boolean;
  /** 내 가입 신청 상태(서버 myMemberStatus). 신청한 적 없거나 비로그인이면 null. */
  myApplicationStatus: GroupMemberStatus | null;
  /** 참여가 확정된 멤버 이름. */
  members: string[];
  /** 멤버 관리 화면의 전체 명단(승인 대기 포함, 서버 순서). */
  memberList: GroupMemberDetail[];
  /** 가입 승인 대기 멤버. 서버가 소모임장에게만 준다. */
  pendingMembers: GroupMemberDetail[];
  notices: GroupDetailNotice[];
}

export type GroupMemberStatus = "approved" | "pending" | "rejected";

export interface GroupMemberDetail {
  userId: string;
  userName: string;
  joinedLabel: string;
  isLeader: boolean;
  isMine: boolean;
  /** 서버 값이 없으면 approved(예전 응답). */
  status: GroupMemberStatus;
}

export interface GroupMemberStatusInput {
  groupId: string;
  targetUserId: string;
  status: Exclude<GroupMemberStatus, "pending">;
}
