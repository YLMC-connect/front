import type { Href } from "expo-router";
import type { Member } from "../types/common";

/** 교회가 승인하기 전이거나 거절해서 앱을 쓸 수 없는 회원인지. 상태를 모르면 막지 않는다. */
export function isApprovalBlocked(member?: Pick<Member, "approval"> | null) {
  return member?.approval === "pending" || member?.approval === "rejected";
}

/** 로그인·가입을 마친 뒤 처음 여는 화면. */
export function homeHrefFor(member?: Pick<Member, "approval"> | null): Href {
  return isApprovalBlocked(member) ? "/pending-approval" : "/";
}
