# prayer (중보기도)

> 기록 성격: 도메인 컨텍스트 | 담당 Phase: P5/P7

## 한 줄 요약

성도가 요일별 기도방에 참여 신청하고, 기도를 완료 체크하고, 기도제목을 등록·응답 요청합니다.

## 현재 동작

- `/prayer` 는 하단 `기도` 탭 루트. 상세·신청·내 기도제목은 기도 탭 Stack 에 push 되고 뒤로가면 `/prayer` 로 온다.
- 루트 overview 는 `GET /api/prayer/cohorts/my`·`topics/my`·`applications/my` 를 `Promise.allSettled` 로 함께 받아, 일부가 실패해도 나머지로 그린다 (#185). 못 받은 목록은 `roomsFailed`·`requestsFailed` 로 표시해 "없어요" 대신 다시 시도를 보이고, 셋 다 실패하면 오류로 던진다.
- 루트는 위에 고정된 세그먼트 `내 기도` / `기도방 신청` 으로 나눈다. 탭을 다시 누르면 `내 기도` 로 돌아온다.
  - `내 기도`: 참여 중인 기도방(`cohorts/my`)과 내 기도제목. 첫 기도방은 강조 카드 하나에 참여율과 `기도방 보기` 글자 버튼을 둔다(완료 버튼 없음). 나머지 기도방은 누르기 카드로 상세에 간다.
- 기도 탭은 두 세그먼트 모두 떠 있는 버튼 `기도 신청·작성` 을 둔다. 누르면 `기도방 신청`(`/prayer/apply`)·`기도제목 작성`(`/modal/prayer-new`) 메뉴가 펼쳐지고, 바깥 덮개를 누르면 닫힌다.
  - `기도방 신청`: 승인 대기 신청(`applications/my` 의 PENDING)과 신청 가능한 기도방(`GET /api/prayer/cohorts/open`, 이 세그먼트를 볼 때만 받음). 승인 대기는 `신청 취소` 보조 버튼 → 확인 후 `DELETE /api/prayer/applications/{id}`. 신청 가능한 방을 누르면 그 요일·시간을 미리 고른 신청 화면을 연다. 이미 멤버이거나 같은 요일·시간으로 승인 대기인 방은 배지만 달고 누르지 않는다. 신청할 수 있는 방이 있으면 맨 위에 `요일·시간 골라 신청하기` 버튼을 두고, 없으면 버튼 없이 `지금은 신청 기간이 아니에요` 빈 상자를 보인다. 서버는 운영 중이고 오늘이 시작일~종료일 안인 방만 신청을 받으며(`cohorts/open`), 따로 신청 기간 값을 주지 않아 다음 신청 기간은 보이지 않는다(#528).
- 신청 화면은 요일·시간만 고르고(신청할 수 있는 방 `cohorts/open` 에서 참여 중·승인 대기인 방을 뺀 것만 눌리고 나머지는 흐리게) `다음` → 확인 창(취소해도 다시 신청할 수 있다고 알림)의 `신청하기` 로 `POST /api/prayer/applications`(`yoil`·`timeSlot`·회원 이름·연락처). 신청자 정보·메모 입력은 두지 않는다. 열린 방이 없거나 연락처가 없으면 고르기 대신 이유를 보인다.
- 기도방 상세(`/prayer/[id]`)는 `GET /api/prayer/cohorts/{id}/status` 와 `GET /api/prayer/topics/board` 로 기도·응답·현황 탭을 그린다. 완료 버튼은 `POST`/`DELETE /api/prayer/cohorts/{id}/completion` 이고, 상세의 `기도` 탭에서 현황을 받았으면 기도제목이 없어도 보인다. 당겨서 새로고침으로 둘 다 다시 받는다. 위 요약 카드(`기도제목 N개` + 내 상태 `완료 전`/`완료` + 이번 주 완료 진행 바)는 스크롤과 함께 올라가고 탭 줄만 상단에 고정된다.
- 기도 탭은 기도할 제목(긴급·진행 중)만 보인다. 기도제목 카드는 보기 카드이고 작성자·날짜는 회색 한 줄이다.
- 응답 탭은 응답완료 기도제목 전체를 `GET /api/prayer/topics/answers`(`lastId`·`size=20`, 응답 `content`·`nextCursor`·`hasNext`)로 최신순 무한 스크롤해 탭 안에서 바로 보인다(탭을 열 때 처음 받는다). 게시판의 `recentAnswers` 는 최근 2주 응답만 와서 쓰지 않고, 따로 있던 기도 응답 화면(`/prayer/answers`)·`응답 전체 보기` 는 없앴다. 응답 카드는 맨 위에 응답 글(본문 크기), 아래 회색 두 줄로 원래 기도제목(`분류 · 제목`)·내용을 줄인다.
- 기도 탭의 진행 중 기도제목은 카테고리 이름순으로 묶어 카테고리마다 소제목(이름·건수)과 구분선을 둔다. 같은 카테고리 안은 서버 순서.
- 기도제목 등록은 `GET /api/prayer/categories` 로 카테고리를 받고 `POST /api/prayer/topics`(`categoryId`·`title`·`content`·`anonymous`).
- 내 기도제목(`/prayer/request`)은 `GET /api/prayer/topics/my` 를 상태 배지 보기 카드로 보이고, 상태마다 할 수 있는 일을 한 줄로 적는다(검토중·응답 요청·반려 사유·응답 글). 공개중 카드에만 `응답받았어요` 보조 버튼이 있고, 누르면 그 카드 안에 응답 입력칸과 `보내기` 가 열려 `POST /api/prayer/topics/{id}/answer-request` 에 `answerContent`(필수)를 보낸다. 비어 있으면 전체용 빈 화면에서 `기도제목 작성` 으로 간다.
- 마이페이지 `중보기도 활동` 은 이 도메인의 `GET /api/prayer/me/history` 를 쓴다.

## 데이터 타입

- 화면 모델은 `PrayerOverview`(`rooms`·`requests`), `PrayerOverviewRoom`(참여 방은 서버가 주면 `myCompleted`), `PrayerRequestSummary`, `PrayerOpenRoom`(`cohorts/open` 행: 월~토만, `myRole` 이 있으면 `joined`). DTO(`src/types/prayerApi.ts`)는 Notion 에 적힌 필드만 가지며, 화면이 쓰지 않는 nullable 필드는 `null` 을 허용한다. `PrayerApplicationDto` 는 값 타입이 페이지에 없어 `unknown` 으로 읽는다.
- 기도방 카드: `myRole` 이 `LEADER`/`MEMBER` 이고 `yoil` 1~6(월~토), `timeSlot` `AM`/`PM` 인 기수만 만든다. 일요일(0)은 `PrayerWeekday` 에 없어 목록에서 빠진다. `cohortName`→제목, `weekCompletedCount`→완료 인원, `completionRate`→참여율.
- 승인 대기 카드: 신청 `status === "PENDING"` 이고 이미 참여 중인 방이 아닐 때. `cohortId` 가 없으면 id 는 `application-{신청 id}`.
- 기도제목 `anonymous`: 서버가 줄 때만 DTO 에 둔다. 익명이면 `writerName` 은 서버가 "익명" 으로 내려 준다.
- 기도제목 상태: `REVIEW`/`OPEN`/`REJECTED`/`ANSWER_REQUESTED`/`ANSWERED`/`HIDDEN` → `reviewing`/`published`/`rejected`/`answerRequested`/`answered`/`hidden`. 설명은 `content`.
- 상세 요일·시간대는 현황 응답 `yoil`(0=일 … 6=토)·`timeSlot` 으로 표시하고 값이 없으면 비운다 (#307). 날짜는 접수일 `receivedAt`(없으면 `createdAt`, 응답은 `answeredAt` 우선)을 "M월 D일"로, 없으면 생략한다. 서버는 `receivedAt` 이 없는 옛 데이터도 등록일 날짜로 채워 준다.

## 결정 사항 (지금 유효한 것만)

- **서버가 준 값만 그린다** — 완료 인원·참여율은 서버 계약상 이번 주 기준이라 문구를 `이번 주` 로 쓴다(오늘 기준 필드 없음).
- **기도 탭 세그먼트는 서버 목록 기준** — `내 기도`(cohorts/my + topics/my) / `기도방 신청`(applications/my PENDING + cohorts/open). 참여 방과 승인 대기 신청을 한 목록에 섞지 않는다. 신청 화면은 `cohortId` 가 아니라 요일·시간으로 신청하므로 신청 가능한 방은 요일·시간만 넘긴다.
- **상세 요약은 할 일 중심** — `기도제목 N개`(긴급+진행 중) + 내 이번 주 상태 `완료 전`/`완료` 배지, 긴급이 있으면 `긴급 N건`. 요일·시간 상자는 제목과 겹쳐 두지 않는다(현황 탭에만). 불러오기 전·실패 시 제목은 `기도방`.
- **기도 탭에 응답을 두지 않는다** — 응답은 응답 탭과 기도 응답 화면에만. 서버에 저장되지 않던 `함께 기도` 버튼은 뺐다.
- **완료 가능 여부는 서버가 정한다** — 현황 `canComplete === false` 일 때만 완료 버튼을 막고 안내를 보인다(null 은 막지 않는다). 멤버 완료(`PRY010`) 제한도 클라이언트 역할로 거르지 않고 서버 오류 코드를 `prayerApiErrorMessages` 문구로 보인다. 이미 완료면 서버 `PRY011` 문구가 뜬다.
- **이번 주 기도 완료는 기도방 상세 안에서만 누른다** — 기도 탭 첫 화면 카드에는 완료 버튼을 두지 않는다.
- **작성자 표시는 이름 표시·익명 중 고른다** — 기본은 이름 표시, 익명이면 `anonymous: true` 를 보내고 서버가 응답 `writerName` 을 "익명" 으로 가린다 (#304). 카테고리는 불러온 첫 항목이 기본 선택되고, 목록이 없으면 등록하지 않는다.
- **이동하는 카드에만 화살표** — 기도방 강조 카드는 `기도방 보기 ›` 글자 버튼, 다른 참여 방·신청 가능한 방은 누르기 카드(›). 내 기도제목 카드는 상세가 없어 화살표 없는 보기 카드다. 목록 이동은 섹션의 `전체보기` 만.
- **기도방 상세의 기도제목은 전역 게시판** — 서버가 기도제목을 기도방에 속하지 않는 전역 데이터로 정했다(`GET /api/prayer/topics/board` 명세: "기도제목은 전역이라 모든 기수가 같은 목록을 봅니다"). 그래서 모든 기도방 상세가 같은 `topics/board` 를 보여 주는 것이 의도된 동작이다. 기수별 조회 API 는 만들지 않는다 (#200).
- **호출 범위** — 사용자 `/api/prayer/*` 만 호출한다. `/api/admin/prayer` 와 `GET /api/mypage/activities/prayers` 는 쓰지 않는다. 기도방 상세 `GET /api/prayer/cohorts/{id}` 는 성공 본문 필드가 Notion 에 없어 화면에 쓰지 않는다 (#135).

## 미결

- 신청 기간 표시: 서버가 신청 기간(이번·다음)을 주면 빈 상자 아래와 신청 버튼 위에 보인다 (#528).
- 일요기도방, 비성도 기도 요청, 참여 승인 정책, 푸시 알림·기도 통계는 후속 Phase.

## 코드 위치

- 화면: `app/(tabs)/prayer/`, `app/modal/prayer-new.tsx`
- 목록 렌더러: `src/components/faith/` (삶공부와 공유)
- 상세 부품: `src/components/prayer/detail/`
- 데이터: `src/services/prayer*`, `src/hooks/usePrayers.ts`, `src/types/prayer*`
- 계약 검사: `scripts/api-contract/prayer.mjs` (`npm run test:api:contract -- prayer`, `validate` 에는 없음)

## 의존성 · 관련 ADR

- common 의 queryClient · queryKeys · UI 컴포넌트, auth 의 현재 사용자(신청 화면 이름·연락처).
- [ADR 0004 — Notion v1 범위와 Expo Dev Client 기준](../adr/0004-notion-v1-dev-client-scope.md)
