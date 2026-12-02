import type { ApiErrorMessageMap } from "../lib/apiErrorMessage";

export const authApiErrorMessages: ApiErrorMessageMap = {
  AUTH002: "이용이 정지된 계정이에요. 교회에 문의해 주세요.",
  MEM001: "이미 사용 중인 아이디입니다.",
  MEM002: "이미 사용 중인 연락처입니다.",
  MEM003: "이미 사용 중인 이메일입니다.",
  MEM004: "사용자 정보를 찾을 수 없습니다.",
  MEM005: "중복확인 항목을 확인해주세요.",
  MEM006: "비밀번호가 일치하지 않습니다.",
  MEM007: "비밀번호는 8자 이상, 영문·숫자 조합이어야 합니다.",
};

export const communionApiErrorMessages: ApiErrorMessageMap = {
  COM001: "존재하지 않는 동행입니다.",
  COM002: "존재하지 않는 사용자입니다.",
  COM003: "해당 동행의 방장만 수행할 수 있는 권한입니다.",
  COM011: "해당 유저는 참여 중인 멤버가 아닙니다.",
  COM012: "이미 해당 동행의 방장입니다.",
  COM014: "이미 가입 신청했어요. 소모임장 승인을 기다려 주세요.",
  COM016: "가입 신청 내역이 없어요.",
  COM017: "이미 승인된 멤버예요. 소모임 나가기를 이용해 주세요.",
};

export const lifeStudyApiErrorMessages: ApiErrorMessageMap = {
  LST001: "삶공부 과정을 찾을 수 없습니다.",
  LST006: "수업 정보를 찾을 수 없습니다.",
  LST012: "출석을 관리할 권한이 없습니다.",
  LST013: "아직 진행되지 않은 수업은 출석할 수 없습니다.",
  LST014: "이 기수의 수강생이 아닙니다.",
  LST016: "휴강한 수업은 출석할 수 없습니다.",
  LST017: "수료 처리 권한이 없습니다.",
};

export const defaultApiErrorMessages: ApiErrorMessageMap = {
  ...authApiErrorMessages,
  ...lifeStudyApiErrorMessages,
};
