import { isRecord, readId, readString } from "../lib/parse";
import { invalidResponse as invalid } from "../lib/reportResponseIssue";
import { readApiUrl } from "../lib/apiClient";
import type {
  MarketCategoryCode,
  MarketCategoryOption,
  MarketDetail,
  MarketDetailComment,
  MarketOverviewItem,
  MarketStatus,
} from "../types/market";
import type {
  ShareCategoryDto,
  ShareCommentDto,
  ShareDetailDto,
} from "../types/marketApi";

const SHARE_STATUS_TO_DOMAIN = {
  AVAILABLE: "sharing",
  RESERVED: "reserved",
  COMPLETED: "done",
} as const satisfies Record<string, MarketStatus>;

const DOMAIN_STATUS_TO_SHARE = {
  sharing: "AVAILABLE",
  reserved: "RESERVED",
  done: "COMPLETED",
} as const satisfies Record<MarketStatus, keyof typeof SHARE_STATUS_TO_DOMAIN>;

const SHARE_ITEM_STATUS_LABEL = {
  NEW: "새것",
  USED: "사용감 있음",
  DAMAGED: "파손 있음",
} as const;

const ITEM_STATUS_TO_SHARE = {
  새것: "NEW",
  "사용감 있음": "USED",
  "파손 있음": "DAMAGED",
} as const;

/** 서버가 준 상대 경로 사진 주소를 API 주소 기준 전체 주소로 바꾼다. */
export function resolveImageUrl(raw: string): string {
  if (/^(https?:|file:|content:|data:)/.test(raw)) return raw;
  const apiUrl = readApiUrl();
  if (apiUrl) {
    const base = apiUrl.replace(/\/+$/, "");
    return raw.startsWith("/") ? `${base}${raw}` : `${base}/${raw}`;
  }
  return raw;
}

/** 상세 응답의 사진을 id·URL 로 읽는다. id 가 없는 사진은 뺀다. */
function readShareImageItems(
  data: Record<string, unknown>,
): { id: string; url: string }[] {
  if (!Array.isArray(data.images)) return [];
  const items: { id: string; url: string }[] = [];
  for (const item of data.images) {
    if (!isRecord(item)) continue;
    const id = readId(item.id);
    const url = readString(item.imageUrl) ?? readString(item.url);
    if (id && url) items.push({ id, url: resolveImageUrl(url) });
  }
  return items;
}

function readShareImageUrls(data: Record<string, unknown>): string[] {
  const urls: string[] = [];
  if (Array.isArray(data.images)) {
    for (const item of data.images) {
      if (typeof item === "string" && item.trim()) {
        urls.push(resolveImageUrl(item.trim()));
      } else if (isRecord(item)) {
        const candidate =
          readString(item.imageUrl) ??
          readString(item.url) ??
          readString(item.fileUrl);
        if (candidate) urls.push(resolveImageUrl(candidate));
      }
    }
  }
  const single = readString(data.thumbnailUrl) ?? readString(data.imageUrl);
  if (single && urls.length === 0) {
    urls.push(resolveImageUrl(single));
  }
  return urls;
}

export function formatShareCreatedLabel(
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

export function toShareStatus(status: MarketStatus) {
  return DOMAIN_STATUS_TO_SHARE[status];
}

export function toShareItemStatus(condition: string) {
  return ITEM_STATUS_TO_SHARE[condition as keyof typeof ITEM_STATUS_TO_SHARE];
}

export function mapShareOverviewItem(
  data: unknown,
  currentUserId: string | null,
  now?: Date,
): MarketOverviewItem | null {
  if (!isRecord(data)) return null;
  const id = readId(data.id);
  const title = readString(data.title);
  const authorId = readString(data.authorId);
  // 작성자 이름이 없는 옛 응답만 아이디로 대신한다(상세와 같은 규칙)
  const authorName = readString(data.authorName) ?? authorId;
  const createdAt = readString(data.createdAt);
  const status =
    SHARE_STATUS_TO_DOMAIN[
      readString(data.status) as keyof typeof SHARE_STATUS_TO_DOMAIN
    ];
  // 카테고리는 서버 코드 그대로 둔다. 앱이 모르는 코드여도 글을 버리지 않는다
  const category = readString(data.categoryCode);
  if (!id || !title || !authorId || !createdAt || !status || !category) {
    return null;
  }

  const images = readShareImageUrls(data);

  return {
    id,
    thumbSeed: Number.parseInt(id, 10) || 0,
    ...(images[0] ? { thumbnailUrl: images[0] } : {}),
    title,
    authorName: authorName ?? authorId,
    createdLabel: formatShareCreatedLabel(createdAt, now),
    status,
    category,
    isMine: Boolean(currentUserId && authorId === currentUserId),
  };
}

export function mapShareDetail(
  data: unknown,
  comments: MarketDetailComment[],
  currentUserId: string | null,
  now?: Date,
): MarketDetail {
  if (!isRecord(data)) invalid(data);
  const id = readId(data.id);
  const title = readString(data.title);
  const content = readString(data.content) ?? "";
  const authorId = readString(data.authorId);
  const authorName = readString(data.authorName) ?? authorId;
  const createdAt = readString(data.createdAt);
  const status =
    SHARE_STATUS_TO_DOMAIN[
      readString(data.status) as keyof typeof SHARE_STATUS_TO_DOMAIN
    ];
  // 카테고리는 서버 코드 그대로 둔다. 앱이 모르는 코드여도 글을 버리지 않는다
  const category = readString(data.categoryCode);
  if (!id || !title || !authorId || !createdAt || !status || !category) {
    invalid(data);
  }

  const mappedId = id as string;
  const mappedTitle = title as string;
  const mappedAuthorId = authorId as string;
  const mappedCreatedAt = createdAt as string;
  const mappedStatus = status as MarketStatus;
  const mappedCategory = category as MarketCategoryCode;
  const dto = data as unknown as ShareDetailDto;
  const condition =
    SHARE_ITEM_STATUS_LABEL[
      readString(dto.itemStatus) as keyof typeof SHARE_ITEM_STATUS_LABEL
    ] ?? "";

  const images = readShareImageUrls(data);
  const imageItems = readShareImageItems(data);
  const location = readString(data.location);

  return {
    id: mappedId,
    thumbSeed: Number.parseInt(mappedId, 10) || 0,
    ...(images.length > 0 ? { images } : {}),
    ...(imageItems.length > 0 ? { imageItems } : {}),
    title: mappedTitle,
    content,
    categoryCode: mappedCategory,
    conditionLabel: condition,
    ...(location ? { location } : {}),
    status: mappedStatus,
    authorName: authorName ?? mappedAuthorId,
    createdLabel: formatShareCreatedLabel(mappedCreatedAt, now),
    isMine: Boolean(currentUserId && mappedAuthorId === currentUserId),
    comments,
  };
}

export function mapShareComment(
  data: unknown,
  currentUserId: string | null,
  now?: Date,
): MarketDetailComment | null {
  if (!isRecord(data)) return null;
  const id = readId(data.id);
  const content = readString(data.content);
  const authorId = readString(data.authorId);
  const authorName = readString(data.authorName) ?? authorId;
  const createdAt = readString(data.createdAt);
  if (!id || !content || !authorId || !authorName || !createdAt) return null;

  const dto = data as unknown as ShareCommentDto;
  const updatedAt = readString(dto.updatedAt);
  return {
    id,
    authorName,
    createdLabel: formatShareCreatedLabel(createdAt, now),
    content,
    isMine: Boolean(currentUserId && authorId === currentUserId),
    isEdited: Boolean(updatedAt && updatedAt !== createdAt),
    isDeleted: false,
  };
}

export function mapShareCommentList(
  data: unknown,
  currentUserId: string | null,
  now?: Date,
) {
  if (!Array.isArray(data)) invalid(data);
  return data.flatMap((item) => {
    const comment = mapShareComment(item, currentUserId, now);
    return comment ? [comment] : [];
  });
}

/** 카테고리 목록을 노출 순서대로. 코드·이름이 없는 항목은 뺀다. */
export function mapShareCategories(data: unknown): MarketCategoryOption[] {
  if (!Array.isArray(data)) invalid(data);
  return (data as ShareCategoryDto[])
    .filter(
      (item) =>
        isRecord(item) &&
        typeof item.code === "string" &&
        item.code.trim() !== "" &&
        typeof item.name === "string" &&
        item.name.trim() !== "",
    )
    .sort((a, b) => (a.orderNum ?? 0) - (b.orderNum ?? 0))
    .map((item) => ({ code: item.code, name: item.name.trim() }));
}
