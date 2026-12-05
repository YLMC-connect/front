export const MARKET_STATUS_TABS = [
  { key: "all", label: "전체" },
  { key: "sharing", label: "나눔중" },
  { key: "reserved", label: "예약중" },
  { key: "done", label: "나눔완료" },
] as const;

export const GROUP_STATUS_TABS = [
  { key: "all", label: "전체" },
  { key: "open", label: "모집중" },
  { key: "joined", label: "참여중" },
  { key: "favorite", label: "관심" },
] as const;

export const LIFE_STUDY_STATUS_TABS = [
  { key: "all", label: "전체" },
  { key: "upcoming", label: "예정" },
  { key: "ongoing", label: "진행중" },
  { key: "completed", label: "완료" },
] as const;

export const PRAYER_WEEKDAY_TABS = [
  { key: "all", label: "전체" },
  { key: "mon", label: "월" },
  { key: "tue", label: "화" },
  { key: "wed", label: "수" },
  { key: "thu", label: "목" },
  { key: "fri", label: "금" },
  { key: "sat", label: "토" },
] as const;
