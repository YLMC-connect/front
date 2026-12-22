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
  COM001: "지워졌거나 없는 모임이에요.",
  COM002: "회원을 찾을 수 없어요.",
  COM003: "모임을 만든 사람만 할 수 있어요.",
  COM006: "모집이 마감됐어요",
  COM008: "소모임장은 탈퇴할 수 없어요. 먼저 이관해주세요",
  COM011: "이 모임의 멤버가 아니에요.",
  COM012: "이미 이 모임을 맡고 있는 분이에요.",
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

/** 기도(중보기도) API 오류 코드. 실서버 명세(PRY001~) 문구를 성도에게 보이는 말로. */
export const prayerApiErrorMessages: ApiErrorMessageMap = {
  PRY001: "존재하지 않는 기도방이에요.",
  PRY002: "존재하지 않는 기도제목이에요.",
  PRY003: "이미 취소되었거나 없는 참여 신청이에요.",
  PRY005: "이미 참여 중인 기도방이에요.",
  PRY006: "이미 신청해서 승인을 기다리는 기도방이에요.",
  PRY007: "이미 처리된 신청은 바꿀 수 없어요.",
  PRY008: "지금은 신청할 수 없는 기도방이에요.",
  PRY010: "이 기도방의 멤버가 아니에요.",
  PRY011: "이번 주 기도 완료는 이미 처리되었어요.",
  PRY012: "기도방 운영 기간이 아니에요.",
  PRY013: "종료된 기도방이에요.",
  PRY014: "이번 주가 아닌 기도 완료는 바꿀 수 없어요.",
};
