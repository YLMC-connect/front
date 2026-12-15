# home (홈)

> 기록 성격: 도메인 컨텍스트 | 담당 Phase: P5/P7

## 한 줄 요약

로그인 성도가 앱에 들어왔을 때 프로필·이번 주일 말씀·오늘의 기도·새벽기도 말씀요약으로 바로 이어지는 진입 허브입니다.

## 현재 동작

- 홈 `app/(tabs)/index.tsx`: sticky 헤더 → 프로필 행(아바타 + 이름, 오른쪽 `내 정보 >` 는 `/mypage`) → 다가오는 일정 → 오늘의 기도 → 새벽기도 말씀요약 → 이번 주일 말씀 카드(맨 아래).
- 이번 주일 말씀은 `GET /api/sermons?page=1&size=1` 첫 항목. 유튜브 썸네일 카드를 누르면 확인 창(유튜브로 이동 / 취소)을 먼저 띄우고, 이동을 고르면 자동 재생 없이 `Linking.openURL` 로 외부 유튜브를 연다. 잘못 눌러 유튜브 앱으로 넘어가지 않게 하려는 결정이다.
- 새벽기도 말씀요약은 `GET /api/daily-qt?page=1&size=1` 첫 항목. 목록에 본문이 없으면 `GET /api/daily-qt/{id}` 로 보충한다. 누르면 `/dawn?id=<id>`.
- 오늘의 기도는 `GET /api/prayer/weekday-topics?weekday=`(인증 없음, 1=월 … 7=일)로 기기 날짜 요일의 요일별 기도를 받아 노출 순서대로 모두 보인다. 항목마다 제목·요약, 기도 내용(`content`)이 있으면 눌러서 펼친다.
- 세 API 는 `Promise.allSettled` 로 함께 부르고, 하나가 실패하거나 비면 그 카드만 숨긴다. 설교·큐티가 둘 다 실패해야 오류 화면.
- 말씀요약 상세 `app/dawn.tsx`(루트 Stack): 날짜 줄 양쪽 이전·다음 버튼은 최근 목록(`GET /api/daily-qt` 30개)에서 날짜순 앞·뒤 글을 찾고, 없으면 비활성.
- 다가오는 일정 카드(`src/components/home/UpcomingScheduleCard.tsx`): `GET /api/schedules/upcoming?size=20`(서버 최대). 보이는 건 2줄이지만 오늘 일정의 `N개 더` 를 서버 최대(20개)까지 세려고 최대로 받는다. 카드 전체는 최대 2줄이다(오늘 일정이 2개 이상이면 다가오는 일정은 보이지 않는다). 오늘 걸친 일정은 맨 위 진한 상자에 "오늘 · 시각"과 큰 제목으로 최대 2개(넘치면 `오늘 일정 N개 더 있어요`), 남은 줄에 다가오는 일정을 순서대로(왼쪽 날짜 칸·기간/시각·부서 색 점). 줄을 누르면 일정 상세, `캘린더 >` 는 캘린더.
- 일정 상세 `app/schedule/[id].tsx`(루트 Stack, `?date=`): 상세 API 가 없어 그 날짜가 속한 달 목록(`GET /api/schedules?year=&month=`)에서 id 로 찾는다. 상단 제목 "교회 일정". 부서(일정 색 점)·큰 제목·"언제" 한 칸(날짜 `12월 7일(월) ~ 19일(토)` + 시간·`13일 동안`, 시작 전이면 `5일 뒤 시작`/`내일 시작` 배지, 날짜 셈은 기기 날짜 기준)·내용. 아래 `내 캘린더에 추가` 는 휴대폰 기본 새 일정 화면(`expo-calendar/legacy` `createEventInCalendarAsync`)을 띄운다.
- 인사 줄에는 `내 정보`(마이페이지)만 둔다. 글씨 크기 버튼은 두지 않는다(마이페이지 맨 위·읽는 화면에서 고름, common 결정 참고).
- 캘린더 `app/calendar.tsx`(루트 Stack, `?date=`): 그 달 일정(`GET /api/schedules?year=&month=`)을 "달력 / 목록"으로 본다. 월 이동은 "‹ 2026년 12월 ›" 처럼 월 제목 양옆에 붙인 가운데 묶음(상단 바 '뒤로'와 세로로 겹쳐 보이지 않게). 달력은 그 달에 필요한 주만큼(4~6주, 이달 날짜가 없는 빈 주는 안 그림), 칸마다 일정 색 막대 2개 + "+n". 주 높이는 그 주 막대 수만큼만 늘고 막대 없는 주는 날짜 줄만(누름 높이 44). 고른 날 일정은 달력 바로 아래 누르기 카드(제목 전부), 없으면 섹션용 빈 상자 + `이달 목록` 글자 버튼. 목록은 날짜별 묶음. 글자 배율(시스템 × 앱)이 1.1 을 넘으면 처음 보기가 목록이고 달력 칸은 색 점. 앞뒤 달 칸은 비워 둔다(서버가 그 달 일정만 준다).
- `npm run test:api:contract -- home` 이 설교·큐티 OpenAPI 계약을 검사한다.

## 데이터 타입

- `HomeOverview` = `{ dailyPrayer: HomeDailyPrayer | null, dawnPrayer: HomeDawnPrayer | null, sundaySermon: HomeSundaySermon | null }`.
- `HomeDailyPrayer`: `isToday`(오늘 요일 기도면 true, 지난 요일 기도로 대신하면 false)·`dateLabel`·`weekdayLabel` 과 `items[]`(`id`·`title`·`summary`·`content`, 비면 빈 글자). 제목이 빈 항목은 뺀다.
- `HomeSundaySermon`: 제목은 끝에 붙은 성경 약어를 정리(`cleanSermonTitle`), 요약은 `bibleText · preacher`, 썸네일은 `youtubeUrl` 에서 뽑은 id 의 `maxresdefault.jpg`.
- `HomeDawnPrayer`: 제목은 `bibleText`(없으면 `title`), 본문은 HTML 을 텍스트로 정제(`stripHtmlToText`), 날짜는 `qtDate`, `href` 는 `/dawn?id=`.
- `ScheduleItem` = `{ id, title, startDate, endDate, allDay, timeLabel?, endTimeLabel?, partName?, description?, color? }`(날짜는 `YYYY-MM-DD`). DTO `ScheduleResponse`(`src/types/scheduleApi.ts`) = `{ id, partId, partName, title, content, startAt, endAt, color }` — `startAt`·`endAt` 은 시간대 없는 한국 시각, 종일은 `00:00:00 ~ 23:59:59`.
- DTO 는 `src/types/homeApi.ts`(`SermonResponse`, `DailyQtResponse`, `PrayerWeekdayTopicResponse`). 프로필은 overview 에 넣지 않고 `authStore.currentUser` 를 쓴다.

## 결정 사항 (지금 유효한 것만)

- **홈 범위는 프로필 진입 + 다가오는 일정 + 주일 말씀 + 오늘 기도 + 새벽기도 요약** — 내 활동 요약·나눔/동행 미리보기는 넣지 않는다. (#109)
- **실패 시 목업으로 덮지 않는다** — 설교·큐티가 없거나 실패하면 `null` 로 두고 카드를 숨긴다. 홈 쿼리는 `staleTime: 0`, 예전 캐시가 섞이지 않게 `queryKeys.home` 에 버전 접미사를 둔다.
- **화면 표기는 "새벽기도 말씀요약"** — API 이름은 `daily-qt` 이지만 게시글 실제 내용이 새벽예배 말씀요약이라 화면 문구는 이 이름을 쓴다. (#198)
- **말씀요약은 게시글 양식에 기대지 않는다** — 평일·주말 글의 HTML 구조가 달라 특정 양식 정규식으로 쪼개지 않고, 확정 필드(`qtDate`, `bibleText`)와 정제한 단락만 쓴다.
- **말씀요약 상세는 루트 Stack(`app/dawn.tsx`)** — 기도 탭 아래에 두면 홈에서 열 때 활성 탭이 기도로 바뀌고 뒤로가기가 `/prayer` 로 가서, 마이페이지처럼 루트로 올렸다. 뒤로가기는 홈으로 돌아온다.
- **오늘의 기도는 관리자가 등록한 요일별 기도만** — 오늘 요일 항목이 없으면 `weekday` 없이 모든 요일을 한 번 더 받아 어제부터 6일 전까지 거슬러 가장 가까운 날의 요일별 기도를 `지난 기도` 배지와 그날 날짜로 보인다(`HomeDailyPrayer.isToday = false`). 일주일 모두 비었거나 오늘 요청이 실패하면 카드를 숨긴다(고정 문구로 채우지 않는다). 다른 화면으로 이동하지 않는다.

- **일정 시각은 서버 숫자 그대로 읽는다** — `startAt` 은 시간대 없는 한국 시각이라 `Date` 로 바꾸지 않고 날짜·시각을 문자열에서 읽는다(기기 시간대가 달라도 하루 밀리지 않게). `Z`·`+09:00` 이 붙은 값만 기기 시간대로 바꾼다.
- **휴대폰 캘린더 추가는 시스템 새 일정 화면만** — 캘린더 읽기 권한을 받지 않으려고 iOS 는 `writeOnlyAccess`, Android 는 `blockedPermissions` 로 캘린더 권한을 막고 OS 화면만 띄운다. 시각은 해외 기기에서도 한국 시각(UTC+9)으로 넣고, 끝 시각이 없으면 1시간, 종일은 마지막 날 다음 날 0시까지.
- **일정 색은 관리자가 고른 `color`** — 종류(category) 필드 대신 서버 색과 부서 이름으로 구분한다. 형식이 `#RRGGBB` 가 아니면 기본 파랑.
- **데이터 소스는 `EXPO_PUBLIC_SCHEDULE_SOURCE`** — 비우면 서버, `mock` 은 개발용 목업, `off` 는 꺼짐(카드 숨김).

## 미결

- 일정 장소 필드 없음(서버 `ScheduleResponse` 에 없음) — 장소·지도 연결은 서버에 필드가 생기면

- 오늘의 기도와 참여 중 요일 기도방 id 를 맞춰 `/prayer/[id]` 로 바로 가는 딥링크 — 매칭 기준 없음
- 새벽기도 출석 체크 API 없음
- 홈 공지 1줄 (후순위)

## 코드 위치

- 화면: `app/(tabs)/index.tsx`, `app/dawn.tsx`, `app/calendar.tsx`, `app/schedule/[id].tsx`, `src/components/home/UpcomingScheduleCard.tsx`, `src/components/schedule/ScheduleParts.tsx`
- 데이터: `src/services/home*`, `src/hooks/useHome.ts`, `src/types/home*` · 일정 `src/services/schedule*`, `src/hooks/useSchedules.ts`, `src/types/schedule*`, `src/lib/calendar.ts`
- 계약 검사: `scripts/api-contract/home.mjs`

## 의존성 · 관련 ADR

- auth 의 현재 사용자(`authStore`) — 프로필 행
- common 의 `queryKeys` · `queryClient` · UI 컴포넌트(`Avatar`, `StickyHeaderScreen`)
- mypage 의 `/mypage` 진입
