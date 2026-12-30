# mypage (MY / 성도 프로필)

> 기록 성격: 도메인 컨텍스트 | 담당 Phase: P4/P7

## 한 줄 요약

내 프로필, 내 활동(활동 내역·중보기도 활동·삶공부 수강 내역), 계정(비밀번호 변경·로그아웃), 고객센터(FAQ·약관 · 정책), 회원 탈퇴를 제공합니다.

## 현재 동작

- 하단 탭이 아니라 더보기 맨 위 이름 줄에서 `/mypage` 루트 Stack 으로 push 되고, 모든 하위 화면도 같은 Stack 에서 우측 슬라이드로 열린다. 루트에도 뒤로가기를 둔다.
- 루트는 프로필 줄(카드 없음) → 글씨 크기 한 줄 → 주제별 카드(내 활동: 활동 내역 / 계정: 비밀번호 변경 / 도움말: 자주 묻는 질문·약관 · 정책) → 로그아웃 보조 버튼과 앱 버전(`app.config.ts` 의 `version`) 순서다. 화면 이름은 더보기의 버튼과 같은 `내 정보`. 글씨 크기는 노약자가 바로 찾도록 프로필 바로 아래에 둔다. 더보기에 있는 기도·삶공부는 여기에 다시 두지 않는다. 프로필 줄 전체를 누르면 프로필 수정으로 간다. 내 정보는 `GET /api/member/me`.
- 프로필 수정(`/mypage/edit`)은 연락처 입력을 맨 위에 두고 `PUT /api/member/me` 로 바꾼다. 이름은 '바꿀 수 없는 정보' 카드에 글자로만 보이고(바꾸려면 교회 사무실 안내), 소속 교회는 바꿀 일이 없어 수정 화면에 두지 않고 내 정보 프로필 줄에만 보인다. `회원 탈퇴` 는 저장 버튼과 떨어진 화면 맨 끝 작은 글자 버튼이다.
- 비밀번호 변경(`/mypage/password`)은 현재·새·확인 입력 후 `PUT /api/member/password`.
- 회원 탈퇴(`/mypage/withdraw`)는 안내 확인 체크 후에만 버튼이 켜지고, 확인 팝업을 한 번 더 거쳐 `DELETE /api/member/me` 후 `/login` 으로 간다. 서버는 탈퇴 후 30일 동안 계정을 보관하고(교회에 요청하면 복구) 그 뒤 개인정보를 파기하므로, 안내 문구도 "즉시 삭제"가 아니라 30일 기준으로 쓴다.
- 활동 내역(`/mypage/activity`)은 `GET /api/mypage/activities/posts`·`comments`·`groups` 의 첫 쪽(20개씩)을 한꺼번에 받아 나눔 글·댓글·소모임·봉사 세 탭으로 보이고, 내리면 탭마다 다음 쪽을 이어 받는다(`useMyPageActivity`). 탭 이름 옆 작은 숫자 배지에 `totalElements` 를 적는다. 탭 전환은 로컬 상태라 히스토리가 쌓이지 않는다. 나눔 줄은 `/market/{id}`, 댓글 줄은 `shareId` 가 있을 때만 `/market/{shareId}`, 소모임 줄은 `/group/{id}` 로 간다.
- 중보기도 활동(`/mypage/prayer-history`)은 기도 화면 `내 기도방` 의 `전체보기` 로 열고, `GET /api/prayer/me/history` 로 활동 중 기도방을 강조 카드(이름·기간·역할·`기도방 가기` → `/prayer/{cohortId}`)로, 지난 기도방을 보기 카드 목록으로 그린다. 날짜는 `yyyy.MM.dd`.
- 삶공부 수강 내역(`/mypage/life-study-history`)은 삶공부 화면의 `내 수강` 이 같은 내용을 보여 앱 안에 여는 버튼을 두지 않는다. `GET /api/mypage/activities/life-studies` 의 `applications`/`ongoing`/`completed` 를 신청 중(있을 때만)/수강 중/수료로 나눈다. 빈 묶음은 섹션용 회색 한 줄 + `과정 보기` 로 줄인다. 과정 줄을 누르면 그 기수의 과정 소개 `/mypage/life-study/[id]?cohortId=` 로 간다(마이페이지 스택, 뒤로가기는 수강 내역).
- FAQ 는 `GET /api/faqs`(카테고리 칩은 응답에서 만든다), 약관 · 정책은 이용약관/개인정보 처리방침 탭 한 화면으로 `GET /api/site-policies/{policyType}`(1=이용약관, 2=개인정보). `/mypage/privacy` 는 개인정보 탭으로 연다.
- 로그아웃은 확인 다이얼로그 뒤 `useAuth().logout()` 을 부르고, 성공·실패와 관계없이 `/login` 으로 간다 (#191).

## 데이터 타입

- 활동 화면 행은 `MyPageActivityPost`·`MyPageActivityComment`·`MyPageActivityGroup`, DTO(`src/types/mypageApi.ts`)는 Notion 에 적힌 필드만 가진다.
- 페이지: 요청 `page` 는 0부터, 응답 `currentPage` 는 1부터라 다음 요청 page 는 `currentPage` 다. `currentPage` 가 1 미만이면 잘못된 응답. 기본 `size` 10, 정렬은 글·댓글 `id,desc`, 소모임 `joinedAt,desc`.
- 나눔 행: `status` `AVAILABLE`/`RESERVED`/`COMPLETED` 를 사진 배지 상태 `open`(배지 없음)/`reserved`(예약중)/`done`(나눔완료)로. 댓글 행은 원글 이동용 `shareId`(없으면 null)를 가진다. 날짜는 `yyyy-MM-dd` → `yyyy.MM.dd`. 댓글 출처는 `shareTitle`. 썸네일 상대 경로는 나눔 탭과 같이 API 주소를 붙인다.
- 소모임 행: 인원 `currentParticipants`, 상태 `status` 는 소모임 목록과 같은 `GroupStatus` 로(모르는 값은 배지 없음), 카테고리는 봉사(`type` VOLUNTEER)면 "봉사", 아니면 `categoryCode` 를 소모임 카테고리 목록 이름으로. 이미 참여한 모임이라 정원·남은 자리·모집중/모집완료는 그리지 않고 개설 승인대기·반려만 배지로 알린다. 세 탭 모두 한 흰 묶음 카드(`ShareList`) 안의 줄이고, 나눔 글은 나눔 탭과 같은 `ShareCard` 를 쓴다. 댓글 줄은 내 댓글이 먼저, 원글 제목은 아래 "○○ 글에 남김" 이다.
- 삶공부 이력 원소는 이름만 있고 값 타입이 없어 `unknown` 으로 읽는다.

## 결정 사항 (지금 유효한 것만)

- **서버가 주지 않는 값은 그리지 않는다** — 중보기도 활동의 이번 달 기도·함께 기도한 제목·피드, 약관 이전 버전, FAQ 문의 안내의 전화번호·운영 시간(교회 사무실 안내 글만 둔다. 질문이 없으면 빈 화면 설명에 담고, 있으면 목록 끝 보기 카드), `현재 비밀번호를 잊으셨나요?`(재설정 흐름 없음), 소속 교회 변경(API 없음)은 두지 않는다.
- **차단 기능은 두지 않는다** — 차단 API 가 없어 차단 사용자 화면과 타 성도 프로필의 차단 상태를 지웠다.
- **원본 없는 MY 화면은 만들지 않는다** — 관심목록·알림설정·고객센터·1:1 문의·계정관리 화면은 디자인 원본이 없어 두지 않는다. 로그아웃은 별도 화면 없이 메뉴에서 처리한다.
- **로그아웃 토큰 정리는 auth 가 소유한다** — MY 화면은 저장소 삭제 결과로 분기하지 않고 `/login` 으로만 보낸다.
- **호출 범위** — 이 도메인은 `/api/mypage/activities/*`·`/api/member/*`·약관/FAQ 만 호출한다. 중보기도 이력은 `GET /api/mypage/activities/prayers` 대신 prayer 도메인의 `GET /api/prayer/me/history` 를 쓴다. `/api/admin` 은 호출하지 않는다 (#137).
- **약관·FAQ 는 서버 데이터만** — 하드코딩 fallback 조항·질문은 두지 않고, 로딩·빈 상태를 따로 그린다. 약관 본문은 `제 N 조` 로 시작하는 줄만 소제목으로 띄우고 나머지는 그대로 둔다.

## 미결

- 문의 API·알림 설정·고객지원 운영 정책은 후속 Phase. 디자인 원본이 생기면 화면을 추가한다.

## 코드 위치

- 화면: `app/mypage/`
- 공용 부품: `src/components/mypage/`
- 활동 데이터: `src/services/mypage*`, `src/types/mypage*`
- 회원·약관·FAQ: `src/services/authAdapter.ts`, `src/hooks/useMember.ts`, `src/services/siteContent*`, `src/hooks/useSiteContent.ts`
- 계약 검사: `scripts/api-contract/mypage.mjs` (`npm run test:api:contract -- mypage`, `validate` 에는 없음)

## 의존성 · 관련 ADR

- auth 의 현재 사용자·로그아웃, prayer 의 내 기도 이력, common 의 queryClient · queryKeys · UI 컴포넌트.
- [ADR 0004 — Notion v1 범위와 Expo Dev Client 기준](../adr/0004-notion-v1-dev-client-scope.md)
