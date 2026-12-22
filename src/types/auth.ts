import type { Member } from "./common";

export interface LoginInput {
  id: string;
  password: string;
}

export interface SignupInput {
  id: string;
  password: string;
  userName: string;
  phone: string;
  email?: string;
}

export type MemberDuplicateType = "id" | "phone" | "email";

export interface MemberDuplicateInput {
  searchType: MemberDuplicateType;
  searchValue: string;
}

export interface MemberAvailability {
  available: boolean;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  member: Member;
}

export type AuthStatus =
  | "restoring"
  | "authenticated"
  | "anonymous"
  | "unavailable";

/** 로그인 화면에 보일 안내. expired: 로그인이 만료됨, signedUp: 가입은 끝났고 로그인만 남음 */
export type LoginNotice = "expired" | "signedUp";
