/** 서버 카테고리 코드(`GET /api/share/categories` 의 `code`). 목록은 서버가 정한다. */
export type MarketCategoryCode = string;

/** 화면에서 고른 카테고리. "all" 은 필터 없음. */
export type MarketCategory = "all" | MarketCategoryCode;

export interface MarketCategoryOption {
  code: MarketCategoryCode;
  name: string;
}

export type MarketStatus = "sharing" | "reserved" | "done";

export interface MarketInput {
  title: string;
  description: string;
  category: MarketCategoryCode;
  condition: string;
  location: string;
  images: string[];
}

export interface MarketUpdateInput {
  marketId: string;
  title: string;
  description: string;
  category: MarketCategoryCode;
  condition: string;
  location: string;
  /** 화면에 남은 사진 순서. 서버 사진 URL 과 새로 고른 기기 사진 URI 가 섞여 있다. */
  images: string[];
  /** 수정 전 서버 사진(id·URL). 남은 사진 중 여기에 있는 것은 유지, 나머지는 새로 올린다. */
  existingImages: MarketImage[];
}

export interface MarketImage {
  id: string;
  url: string;
}

export interface MarketOverviewItem {
  id: string;
  thumbSeed: number;
  thumbnailUrl?: string;
  title: string;
  authorName: string;
  /** 서버 작성 시각 원본. 화면에서 formatRelativeTime 으로 그린다. */
  createdAt: string;
  status: MarketStatus;
  category: MarketCategoryCode;
  isMine: boolean;
}

export interface MarketOverview {
  items: MarketOverviewItem[];
}

/** 나눔 댓글·대댓글 최대 글자 수(서버 VARCHAR(300)). */
export const MARKET_COMMENT_MAX_LENGTH = 300;

export interface MarketDetailComment {
  id: string;
  /** 대댓글이면 최상위 댓글 id. 최상위 댓글이면 없다. */
  parentId?: string;
  authorName: string;
  /** 서버 작성 시각 원본. 화면에서 formatRelativeTime 으로 그린다. */
  createdAt: string;
  content?: string;
  isMine: boolean;
  /** 나눔 글쓴이가 쓴 댓글이면 true. 이름 옆 '작성자' 표시에 쓴다. */
  isPostAuthor: boolean;
  isEdited: boolean;
  isDeleted: boolean;
  /** 최상위 댓글의 대댓글(등록순). 대댓글에는 없다. */
  replies?: MarketDetailComment[];
}

export interface MarketCommentInput {
  marketId: string;
  content: string;
  /** 답글을 달 댓글 id. 없으면 최상위 댓글. */
  parentId?: string;
}

export interface MarketCommentTarget {
  marketId: string;
  commentId: string;
}

export interface MarketPostTarget {
  marketId: string;
}

export interface MarketStatusUpdateInput extends MarketPostTarget {
  status: MarketStatus;
}

export interface MarketCommentUpdateInput extends MarketCommentTarget {
  content: string;
}

export interface MarketDetail {
  id: string;
  thumbSeed: number;
  images?: string[];
  title: string;
  content: string;
  categoryCode: MarketCategoryCode;
  conditionLabel: string;
  /** 수령 장소. 옛 글은 비어 있을 수 있다. */
  location?: string;
  /** 서버 사진 id·URL (수정 시 유지할 사진을 고르는 데 쓴다). */
  imageItems?: MarketImage[];
  status: MarketStatus;
  authorName: string;
  /** 서버 작성 시각 원본. 화면에서 formatRelativeTime 으로 그린다. */
  createdAt: string;
  isMine: boolean;
  comments: MarketDetailComment[];
}
