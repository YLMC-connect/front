import { httpMarketDataSource } from "./marketHttpDataSource";
import type {
  MarketCategoryCode,
  MarketCategoryOption,
  MarketCommentInput,
  MarketCommentTarget,
  MarketCommentUpdateInput,
  MarketDetail,
  MarketOverview,
  MarketInput,
  MarketPostTarget,
  MarketStatusUpdateInput,
  MarketUpdateInput,
} from "../types/market";
import { MARKET_COMMENT_MAX_LENGTH } from "../types/market";

export interface MarketOverviewPage {
  items: MarketOverview["items"];
  hasNext: boolean;
  nextCursor?: number | null;
}

export interface MarketDataSource {
  getCategories(): Promise<MarketCategoryOption[]>;
  getOverviewPage(params?: {
    lastId?: number | null;
    size?: number;
    category?: MarketCategoryCode;
    /** 제목·내용에서 찾을 말. */
    keyword?: string;
  }): Promise<MarketOverviewPage>;
  getMyOverviewPage(params?: {
    lastId?: number | null;
    size?: number;
    category?: MarketCategoryCode;
  }): Promise<MarketOverviewPage>;
  getDetail(id: string): Promise<MarketDetail>;
  createPost(input: MarketInput): Promise<MarketDetail>;
  updatePost(input: MarketUpdateInput): Promise<MarketDetail>;
  deletePost(input: MarketPostTarget): Promise<void>;
  updateStatus(input: MarketStatusUpdateInput): Promise<void>;
  createComment(input: MarketCommentInput): Promise<void>;
  updateComment(input: MarketCommentUpdateInput): Promise<void>;
  deleteComment(input: MarketCommentTarget): Promise<void>;
}

function normalizeCommentContent(value: string) {
  const content = value.trim();
  if (!content) throw new Error("댓글 내용을 입력해주세요.");
  if (content.length > MARKET_COMMENT_MAX_LENGTH) {
    throw new Error(
      `댓글은 ${MARKET_COMMENT_MAX_LENGTH}자 이내로 입력해 주세요.`,
    );
  }
  return content;
}

export function createMarketService(dataSource: MarketDataSource) {
  return {
    fetchCategories: () => dataSource.getCategories(),
    fetchOverviewPage: (params?: {
      lastId?: number | null;
      size?: number;
      category?: MarketCategoryCode;
      keyword?: string;
    }) => dataSource.getOverviewPage(params),
    fetchMyOverviewPage: (params?: {
      lastId?: number | null;
      size?: number;
      category?: MarketCategoryCode;
    }) => dataSource.getMyOverviewPage(params),
    fetchDetail: (id: string) => dataSource.getDetail(id),
    createPost: (input: MarketInput) => {
      const normalized = {
        ...input,
        title: input.title.trim(),
        description: input.description.trim(),
        location: input.location.trim(),
      };
      if (normalized.title.length < 2 || normalized.title.length > 30) {
        throw new Error("제목은 2~30자로 입력해주세요.");
      }
      if (
        normalized.description.length < 5 ||
        normalized.description.length > 500
      ) {
        throw new Error("상세 설명은 5~500자로 입력해주세요.");
      }
      if (!normalized.category) throw new Error("카테고리를 골라주세요.");
      if (!normalized.location) throw new Error("수령 장소를 입력해주세요.");
      if (normalized.images.length < 1) {
        throw new Error("사진을 1장 이상 추가해주세요.");
      }
      return dataSource.createPost(normalized);
    },
    updatePost: (input: MarketUpdateInput) => {
      const normalized = {
        ...input,
        title: input.title.trim(),
        description: input.description.trim(),
        location: input.location.trim(),
      };
      if (!normalized.title || normalized.title.length > 50) {
        throw new Error("제목은 1~50자로 입력해주세요.");
      }
      if (
        normalized.description.length < 5 ||
        normalized.description.length > 500
      ) {
        throw new Error("상세 설명은 5~500자로 입력해주세요.");
      }
      if (!normalized.category) throw new Error("카테고리를 골라주세요.");
      if (!normalized.location) throw new Error("수령 장소를 입력해주세요.");
      if (normalized.images.length < 1) {
        throw new Error("사진을 1장 이상 추가해주세요.");
      }
      return dataSource.updatePost(normalized);
    },
    deletePost: (input: MarketPostTarget) => dataSource.deletePost(input),
    updateStatus: (input: MarketStatusUpdateInput) =>
      dataSource.updateStatus(input),
    createComment: (input: MarketCommentInput) =>
      dataSource.createComment({
        ...input,
        content: normalizeCommentContent(input.content),
      }),
    updateComment: (input: MarketCommentUpdateInput) =>
      dataSource.updateComment({
        ...input,
        content: normalizeCommentContent(input.content),
      }),
    deleteComment: (input: MarketCommentTarget) =>
      dataSource.deleteComment(input),
  };
}

const marketService = createMarketService(httpMarketDataSource);

export const fetchMarketCategories = marketService.fetchCategories;
export const fetchMarketOverviewPage = marketService.fetchOverviewPage;
export const fetchMyMarketOverviewPage = marketService.fetchMyOverviewPage;
export const fetchMarketDetail = marketService.fetchDetail;
export const createMarketPost = marketService.createPost;
export const updateMarketPost = marketService.updatePost;
export const deleteMarketPost = marketService.deletePost;
export const updateMarketStatus = marketService.updateStatus;
export const createMarketComment = marketService.createComment;
export const updateMarketComment = marketService.updateComment;
export const deleteMarketComment = marketService.deleteComment;
