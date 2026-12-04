import { isRecord, readId, readString } from "../lib/parse";
import { invalidResponse as invalid } from "../lib/reportResponseIssue";
import type {
  GroupCategory,
  GroupCategoryOption,
  GroupDetail,
  GroupDetailNotice,
  GroupManagerCandidate,
  GroupMemberDetail,
  GroupMemberStatus,
  GroupOverviewItem,
  GroupRecruitStatus,
  GroupServiceOverviewItem,
  GroupStatus,
} from "../types/group";
import type { CommunionManagerCandidateDto } from "../types/groupApi";
const COMMUNION_STATUS_TO_DOMAIN = {
  RECRUITING: "open",
  CLOSED: "closed",
  COMPLETED: "closed",
  PENDING: "pending",
  REJECTED: "rejected",
} as const satisfies Record<string, GroupStatus>;

const MEMBER_STATUS_TO_DOMAIN: Record<string, GroupMemberStatus> = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
};

const GROUP_STATUS_LABEL: Record<GroupStatus, string> = {
  open: "모집중",
  closed: "모집완료",
  pending: "승인대기",
  rejected: "반려",
};

/** 서버 모임 상태(RECRUITING 등)를 앱 상태로. 모르는 값이면 null. */
export function toGroupStatus(
  raw: string | null | undefined,
): GroupStatus | null {
  if (!raw || !Object.hasOwn(COMMUNION_STATUS_TO_DOMAIN, raw)) return null;
  return COMMUNION_STATUS_TO_DOMAIN[
    raw as keyof typeof COMMUNION_STATUS_TO_DOMAIN
  ];
}

/** 배지 글자. */
export function groupStatusLabel(status: GroupStatus) {
  return GROUP_STATUS_LABEL[status];
}

/** 배지 색: 모집중=success, 승인대기=warning, 반려=danger, 모집완료=neutral. */
export function groupStatusTone(
  status: GroupStatus,
): "success" | "warning" | "danger" | "neutral" {
  if (status === "open") return "success";
  if (status === "pending") return "warning";
  if (status === "rejected") return "danger";
  return "neutral";
}

/** 승인 전·반려 모임은 공개 목록에 두지 않고 내 모임에서만 보인다. */
export function isApprovedGroupStatus(status: GroupStatus) {
  return status === "open" || status === "closed";
}

const COMMUNION_STATUS_LABEL = {
  RECRUITING: "모집중",
  CLOSED: "모집완료",
  COMPLETED: "모집완료",
} as const;

// 카테고리 이름은 서버 목록(`GET /api/communion/categories`)을 쓴다.
// 목록을 아직 받지 못했거나 받지 못했을 때만 아래 이름으로 대신한다.
const FALLBACK_CATEGORY_NAME: Record<string, string> = {
  WORSHIP_STUDY: "성경공부·예배",
  PRAYER: "기도모임",
  HOBBY_CULTURE: "취미·문화",
  SPORTS_HEALTH: "운동·건강",
  OTHER: "기타",
};

export const FALLBACK_GROUP_CATEGORIES: readonly GroupCategoryOption[] =
  Object.entries(FALLBACK_CATEGORY_NAME).map(([code, name]) => ({
    code,
    name,
  }));

/** 카테고리 코드의 이름. 서버 목록 → 기본 이름 → "기타" 순으로 찾는다. */
export function groupCategoryName(
  code: string,
  categories?: readonly GroupCategoryOption[],
) {
  return (
    categories?.find((category) => category.code === code)?.name ??
    FALLBACK_CATEGORY_NAME[code] ??
    "기타"
  );
}

/** 카테고리 목록 응답. 코드·이름이 없는 항목은 버린다. */
export function readCommunionCategories(data: unknown): GroupCategoryOption[] {
  if (!Array.isArray(data)) invalid(data);
  return (data as unknown[]).flatMap((item) => {
    if (!isRecord(item)) return [];
    const code = readString(item.code);
    const name = readString(item.name);
    return code && name ? [{ code, name }] : [];
  });
}

function readCount(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function formatCommunionCreatedLabel(
  createdAt: string,
  now: Date = new Date(),
) {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return createdAt;
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return "방금 전";
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}일 전`;
  return `${date.getFullYear()}.${date.getMonth() + 1}.${date.getDate()}`;
}

export function toCommunionStatus(status: GroupRecruitStatus): string {
  return status === "open" ? "RECRUITING" : "COMPLETED";
}

export function toNoticePreview(content: string) {
  return content.replace(/\s+/g, " ").trim().slice(0, 100);
}

export function mapCommunionOverviewItem(
  data: unknown,
  joinedIds: Set<string>,
): GroupOverviewItem | null {
  if (!isRecord(data)) return null;
  const id = readId(data.id);
  const name = readString(data.title);
  const status = toGroupStatus(readString(data.status));
  // 카테고리는 서버 코드 그대로 둔다. 앱이 모르는 코드여도 모임을 버리지 않는다
  const category = readString(data.categoryCode);
  const currentMembers = readCount(data.currentParticipants);
  const maxMembers = readCount(data.maxParticipants);
  if (
    !id ||
    !name ||
    !status ||
    !category ||
    currentMembers == null ||
    maxMembers == null
  ) {
    return null;
  }

  return {
    id,
    name,
    description: "",
    category,
    schedule: readString(data.schedule) ?? "",
    location: readString(data.location) ?? "",
    currentMembers,
    maxMembers,
    status,
    isJoined: joinedIds.has(id),
  };
}

export function mapCommunionServiceItem(
  data: unknown,
): GroupServiceOverviewItem | null {
  if (!isRecord(data)) return null;
  const id = readId(data.id);
  const name = readString(data.title);
  const currentMembers = readCount(data.currentParticipants);
  const maxMembers = readCount(data.maxParticipants);
  const status = readString(data.status);
  if (!id || !name || currentMembers == null || maxMembers == null || !status) {
    return null;
  }
  const statusLabel =
    COMMUNION_STATUS_LABEL[status as keyof typeof COMMUNION_STATUS_LABEL];
  if (!statusLabel) return null;

  return {
    id,
    name,
    description: "",
    schedule: readString(data.schedule) ?? "",
    location: readString(data.location) ?? "",
    currentMembers,
    maxMembers,
    statusLabel,
    linkedGroupId: id,
  };
}

export function mapCommunionDetail(
  data: unknown,
  notices: GroupDetailNotice[],
  members: GroupMemberDetail[],
  currentUserId: string | null,
): GroupDetail {
  if (!isRecord(data)) invalid(data);
  const id = readId(data.id);
  const name = readString(data.title);
  const content = readString(data.content) ?? "";
  const leaderId = readString(data.leaderId);
  const leaderName = readString(data.leaderName) ?? leaderId;
  const status = toGroupStatus(readString(data.status));
  // 카테고리는 서버 코드 그대로 둔다. 앱이 모르는 코드여도 모임을 버리지 않는다
  const category = readString(data.categoryCode);
  const currentMembers = readCount(data.currentParticipants);
  const maxMembers = readCount(data.maxParticipants);
  if (
    !id ||
    !name ||
    !leaderId ||
    !leaderName ||
    !status ||
    !category ||
    currentMembers == null ||
    maxMembers == null
  ) {
    invalid(data);
  }

  const mappedId = id as string;
  const mappedName = name as string;
  const mappedLeaderId = leaderId as string;
  const mappedLeaderName = leaderName as string;
  const mappedStatus = status as GroupStatus;
  const mappedCategory = category as GroupCategory;
  const isLeader =
    data.isLeader === true ||
    Boolean(currentUserId && mappedLeaderId === currentUserId);
  const myApplicationStatus =
    MEMBER_STATUS_TO_DOMAIN[readString(data.myMemberStatus) ?? ""] ?? null;

  const approvedMembers = members.filter(
    (member) => member.status === "approved",
  );
  return {
    id: mappedId,
    name: mappedName,
    description: content,
    category: mappedCategory,
    schedule: readString(data.schedule) ?? "",
    location: readString(data.location) ?? "",
    requiresApproval: data.requiresApproval === true,
    currentMembers: currentMembers as number,
    maxMembers: maxMembers as number,
    status: mappedStatus,
    leaderName: mappedLeaderName,
    isLeader,
    isJoined:
      isLeader ||
      myApplicationStatus === "approved" ||
      Boolean(
        currentUserId &&
        approvedMembers.some((member) => member.userId === currentUserId),
      ),
    // 화면은 첫 멤버에 소모임장 왕관을 그리므로 소모임장을 맨 앞에 둔다.
    members: [...approvedMembers]
      .sort((a, b) => Number(b.isLeader) - Number(a.isLeader))
      .map((member) => member.userName),
    myApplicationStatus,
    pendingMembers: members.filter((member) => member.status === "pending"),
    notices,
  };
}

export function mapCommunionNotice(
  data: unknown,
  now?: Date,
): GroupDetailNotice | null {
  if (!isRecord(data)) return null;
  const id = readId(data.id);
  const title = readString(data.title);
  const content = readString(data.content);
  const createdAt = readString(data.createdAt);
  if (!id || !title || !content || !createdAt) return null;
  const updatedAt = readString(data.updatedAt);
  return {
    id,
    title,
    content,
    preview: toNoticePreview(content),
    createdLabel: formatCommunionCreatedLabel(createdAt, now),
    isEdited: Boolean(updatedAt && updatedAt !== createdAt),
  };
}

function noticeTime(item: unknown) {
  const createdAt = isRecord(item) ? readString(item.createdAt) : null;
  const time = createdAt ? new Date(createdAt).getTime() : Number.NaN;
  return Number.isNaN(time) ? null : time;
}

/**
 * 공지 목록. 서버 순서에 기대지 않고 최신 글(createdAt 내림차순)을 앞에 둔다.
 * 상세의 '최근 공지' 카드가 맨 앞 공지를 쓰기 때문이다. 시각을 못 읽는 글은 맨 뒤(받은 순서대로)로 보낸다.
 */
export function mapCommunionNoticeList(data: unknown, now?: Date) {
  if (!Array.isArray(data)) invalid(data);
  const sorted = [...(data as unknown[])].sort((a, b) => {
    const left = noticeTime(a);
    const right = noticeTime(b);
    if (left == null) return right == null ? 0 : 1;
    if (right == null) return -1;
    return right - left;
  });
  return sorted.flatMap((item) => {
    const notice = mapCommunionNotice(item, now);
    return notice ? [notice] : [];
  });
}

export function mapCommunionMember(
  data: unknown,
  leaderId: string | null,
  currentUserId: string | null,
  now?: Date,
): GroupMemberDetail | null {
  if (!isRecord(data)) return null;
  const userId = readString(data.userId);
  const userName = readString(data.userName);
  const joinedAt = readString(data.joinedAt);
  if (!userId || !userName || !joinedAt) return null;
  return {
    userId,
    userName,
    joinedLabel: formatCommunionCreatedLabel(joinedAt, now),
    isLeader: Boolean(leaderId && userId === leaderId),
    isMine: Boolean(currentUserId && userId === currentUserId),
    status:
      MEMBER_STATUS_TO_DOMAIN[readString(data.status) ?? ""] ?? "approved",
  };
}

export function mapCommunionMemberList(
  data: unknown,
  leaderId: string | null,
  currentUserId: string | null,
  now?: Date,
) {
  if (!Array.isArray(data)) invalid(data);
  return data.flatMap((item) => {
    const member = mapCommunionMember(item, leaderId, currentUserId, now);
    return member ? [member] : [];
  });
}

/** 희망 담당자 후보 목록. 모양이 맞지 않는 줄은 버리고, 목장이 없으면 빈 글자. */
export function mapManagerCandidates(data: unknown): GroupManagerCandidate[] {
  if (!Array.isArray(data)) return [];
  return data.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Partial<CommunionManagerCandidateDto>;
    if (row.userId == null || !row.userName) return [];
    return [
      {
        userId: String(row.userId),
        userName: String(row.userName),
        mokjangName: row.mokjangName ? String(row.mokjangName) : "",
      },
    ];
  });
}
