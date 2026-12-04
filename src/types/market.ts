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

export interface MarketDetailComment {
  id: string;
  authorName: string;
  /** 서버 작성 시각 원본. 화면에서 formatRelativeTime 으로 그린다. */
  createdAt: string;
  content?: string;
  isMine: boolean;
  isEdited: boolean;
  isDeleted: boolean;
}

export interface MarketCommentInput {
  marketId: string;
  content: string;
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
