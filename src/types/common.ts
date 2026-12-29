export const USER_ROLES = [
  "ADMIN",
  "USER",
  "MANAGER_COMMUNION",
  "MANAGER_SHARE",
  "MANAGER_LIFESTUDY",
  "MANAGER_PRAYER",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

/** 가입 승인 상태. 교회가 확인하기 전(pending)이거나 거절(rejected)이면 앱을 쓸 수 없다. */
export type MemberApproval = "pending" | "approved" | "rejected";

export interface Member {
  id: string;
  name: string;
  profileImage?: string;
  department?: string;
  role: UserRole;
  phone?: string;
  email?: string;
  point?: number;
  /** 로그인·토큰 재발급 응답에는 없어 모를 수 있다(undefined). */
  approval?: MemberApproval;
}
