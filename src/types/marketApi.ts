export interface ShareListItemDto {
  id: number;
  title: string;
  status: string;
  categoryCode: string;
  itemStatus?: string;
  authorId: string;
  /** 작성자 이름. 탈퇴 후 파기된 회원은 "탈퇴한 성도" */
  authorName?: string | null;
  createdAt: string;
  viewCount?: number;
  /** 대표(첫 번째) 사진 경로. 사진이 없으면 null */
  imageUrl?: string | null;
}

export interface ShareListResponseDto {
  content: ShareListItemDto[];
  nextCursor: number | null;
  hasNext: boolean;
}

export interface ShareAttachmentDto {
  id: number;
  imageUrl: string;
  originalName?: string;
  sortOrder?: number;
}

export interface ShareDetailDto {
  id: number;
  title: string;
  content: string;
  status: string;
  categoryCode: string;
  itemStatus?: string;
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt?: string;
  images?: ShareAttachmentDto[];
  viewCount?: number;
}

export interface ShareCommentDto {
  id: number;
  /** 최상위 댓글이면 null. 대댓글은 한 단계만 있다. */
  parentId?: number | null;
  /** 지운 최상위 댓글은 대댓글이 남아 있으면 '삭제된 댓글입니다.' 로 온다. */
  content: string;
  deleted?: boolean;
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt?: string;
  /** 최상위 댓글에만 온다. 등록순. */
  replyCount?: number | null;
  replies?: ShareCommentDto[] | null;
}

/** POST /api/share/{id}/comments 본문. parentId 를 보내면 대댓글. */
export interface ShareCommentRequestDto {
  content: string;
  parentId?: number;
}

/** GET /api/share/categories 항목. 노출 순서(orderNum) 오름차순. */
export interface ShareCategoryDto {
  id: number;
  code: string;
  name: string;
  orderNum: number | null;
}
