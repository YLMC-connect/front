import { isRecord, readId, readString } from "../lib/parse";
import { invalidResponse as invalid } from "../lib/reportResponseIssue";
import { resolveImageUrl } from "../lib/imageUrl";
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
import { formatRelativeTime } from "../lib/relativeTime";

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

/** 상대 시각 문구. 화면에서 그릴 때 쓰는 {@link formatRelativeTime} 과 같다. */
export const formatShareCreatedLabel = formatRelativeTime;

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
    createdAt,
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
    createdAt: mappedCreatedAt,
    isMine: Boolean(currentUserId && mappedAuthorId === currentUserId),
    comments,
  };
}

/**
 * 댓글 한 개. 최상위 댓글이면 `replies` 의 대댓글도 함께 옮긴다.
 * 지운 최상위 댓글(`deleted`)은 대댓글이 남아 있을 때만 오며, 내용은 비운다.
 */
export function mapShareComment(
  data: unknown,
  currentUserId: string | null,
  postAuthorId?: string | null,
): MarketDetailComment | null {
  if (!isRecord(data)) return null;
  const id = readId(data.id);
  const isDeleted = data.deleted === true;
  const content = readString(data.content);
  const authorId = readString(data.authorId);
  const authorName = readString(data.authorName) ?? authorId;
  const createdAt = readString(data.createdAt);
  if (!id || (!content && !isDeleted) || !authorId || !authorName || !createdAt)
    return null;

  const dto = data as unknown as ShareCommentDto;
  const updatedAt = readString(dto.updatedAt);
  const parentId = readId(data.parentId);
  const replies = Array.isArray(data.replies)
    ? mapShareCommentList(data.replies, currentUserId, postAuthorId)
    : undefined;
  return {
    id,
    ...(parentId ? { parentId } : {}),
    authorName,
    createdAt,
    ...(!isDeleted && content ? { content } : {}),
    isMine: Boolean(currentUserId && authorId === currentUserId),
    isPostAuthor: Boolean(postAuthorId && authorId === postAuthorId),
    // 지울 때도 updatedAt 이 바뀌므로, 지운 댓글은 '수정됨'으로 치지 않는다
    isEdited: !isDeleted && Boolean(updatedAt && updatedAt !== createdAt),
    isDeleted,
    ...(parentId ? {} : { replies: replies ?? [] }),
  };
}

export function mapShareCommentList(
  data: unknown,
  currentUserId: string | null,
  postAuthorId?: string | null,
): MarketDetailComment[] {
  if (!Array.isArray(data)) invalid(data);
  return data.flatMap((item) => {
    const comment = mapShareComment(item, currentUserId, postAuthorId);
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
