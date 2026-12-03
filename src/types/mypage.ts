import type { GroupStatus } from "./group";

/** 나눔 상태. 나눔중(open)은 표시 없음, 예약·나눔완료는 사진 왼쪽 위 배지. */
export type MyPageActivityPostState = "open" | "reserved" | "done";

/** 활동 화면 나눔 행. 화면이 그리는 값만 둔다. */
export interface MyPageActivityPost {
  id: string;
  thumb: number;
  /** 나눔 첫 사진. 없으면 thumb 색 칸. */
  thumbnailUri: string | null;
  title: string;
  state: MyPageActivityPostState;
  /** 나눔 카테고리 코드. 이름은 화면이 나눔 카테고리 목록에서 찾는다. */
  categoryCode: string | null;
  date: string;
}

/** 활동 화면 댓글 행. */
export interface MyPageActivityComment {
  id: string;
  /** 댓글을 단 나눔 글 id. 서버가 주지 않으면 null 이고 줄을 눌러도 이동하지 않는다. */
  shareId: string | null;
  content: string;
  src: string;
  date: string;
}

/** 활동 화면 소모임 행. */
export interface MyPageActivityGroup {
  id: string;
  name: string;
  members: number;
  /** 정원. 서버가 주지 않으면 null(인원 막대 대신 인원만). */
  maxMembers: number | null;
  /** 모집 상태. 앱이 모르는 값이면 null(배지 없음). */
  status: GroupStatus | null;
  /** 소모임 카테고리 코드(이름은 화면이 카테고리 목록에서 찾는다). 봉사·없음은 null. */
  categoryCode: string | null;
  /** 봉사면 true. 카테고리 배지 대신 "봉사". */
  isVolunteer: boolean;
  joined: string;
  seed: number;
}

/** 화면 목록. currentPage는 응답 기준 1부터이고 nextPage는 다음 요청 0-based page다. */
export interface MyPageActivityList<T> {
  items: T[];
  currentPage: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
  nextPage: number | null;
}
