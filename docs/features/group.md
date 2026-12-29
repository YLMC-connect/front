# group (소모임)

> 기록 성격: 도메인 컨텍스트 | 담당 Phase: P1/P3/P7

## 한 줄 요약

성도가 소모임·봉사를 탐색하고 참여하거나 새 모임을 개설할 수 있게 합니다.

## 현재 동작

- `/group` 은 하단 `소모임` 탭, `/volunteer` 는 `봉사` 탭 루트. 두 탭은 `GroupListScreen`(`kind`) 하나를 쓴다. 소모임은 `전체` | `내 소모임` + 카테고리 필터 + `소모임 개설`, 봉사는 `전체` | `내 봉사` + `봉사 개설`, 둘 다 머리글 오른쪽 `검색`.
- 카테고리를 고르거나 검색하면 `GET /api/communion?type=&categoryCode=&keyword=` 로 서버가 거른 목록을 따로 받는다(제목·내용 검색, 커서 무한 스크롤). 소모임은 카테고리와 검색어를 함께 쓸 수 있고, 봉사는 검색어만 쓴다.
- 소모임 목록은 `GET /api/communion?type=SMALL_GROUP&size=&lastId=` 커서 무한 스크롤. 첫 페이지에서만 `type=VOLUNTEER` 목록과 `/api/communion/my?type=VOLUNTEER` (내 봉사)·`type=SMALL_GROUP`(내 소모임)을 함께 읽는다. 멤버 명단은 상세와 같은 캐시를 쓴다. 가입·탈퇴·신청 취소는 상세를 미리 확인하지 않고 바로 보내며, 서버가 이미 그 상태라고 답하면(`COM007`·`COM009`·`COM014`·`COM016`) 성공으로 본다. 목록·상세는 당겨서 새로고침.
- 상세 `/group/[id]` 는 `GET /api/communion/{id}` + `/members` + `/notices`. 참여 `POST /join`, 대기 중 신청 취소 `DELETE /apply`, 탈퇴 `DELETE /leave`. 상세·공지·멤버는 연 탭의 Stack 에 쌓여(봉사는 `/volunteer/[id]`·`/volunteer/members`, 같은 화면을 다시 내보냄, 앞부분은 `useGroupBase()`) 뒤로가기 시 같은 필터·목록으로 돌아온다.
- 소모임 개설·수정 `modal/group-new`, 봉사 개설·수정 `modal/volunteer-new`(`type=VOLUNTEER`): `POST /api/communion`(JSON), `PUT /api/communion/{id}`. 개설하면 창을 닫고 목록 위에 상세를 쌓고, 수정은 창만 닫는다.
- 개설 2단계의 `희망 담당자`(선택)는 가운데 팝업에서 `GET /api/communion/manager-candidates?name=` 로 찾는다(이름 전체, 최대 20건, 동명이인은 서버가 `홍길동B` 처럼 접미사).
- 소모임장 관리: 모집 상태 `PUT /{id}/status`, 삭제 `DELETE /{id}`, 내보내기 `DELETE /{id}/kick/{targetUserId}`, 이관 `PUT /{id}/leader`, 공지 CUD `/{id}/notices[/{noticeId}]`.
- 멤버 화면 `/group/members` 는 상세 `전체보기` 로 일반 멤버도 들어온다(탭 없이 목록만). 소모임장에게는 `멤버 N | 가입 신청 M` 밑줄 탭이 있고, 상세의 가입 신청 배너는 `&tab=requests` 로 신청 탭부터 연다. 내보내기·이관은 소모임장이 멤버 줄을 누르면 여는 시트에서 고른다.
- 공지 화면 `/group/notices?id=` 는 지난 공지 목록이다. 소모임장은 맨 위 `새 공지 쓰기`(`&mode=write`)와 카드를 눌러 수정 폼(`&noticeId=`)으로 가고, 멤버는 내용까지 읽기만 한다. 폼은 저장·삭제 뒤 이전 화면으로 돌아간다.
- `npm run test:api:contract -- group` 이 소모임·봉사 Swagger endpoint 와 화면 필수 계약을 검사한다.

## 데이터 타입

- 화면 모델: `GroupOverview`(groups · services · myGroups · myServices), `GroupDetail`, `GroupMemberDetail`, `GroupDetailNotice`(수정 폼용 전체 `content`). 쓰기 입력은 `GroupInput` / `GroupUpdateInput` / `GroupStatusUpdateInput` / `GroupKickMemberInput` / `GroupTransferLeaderInput`(`newLeaderUserId`) / `GroupNotice*Input`.
- DTO: `src/types/groupApi.ts` 의 `Communion*Dto`.
- 공지 목록은 mapper 가 `createdAt` 내림차순으로 정렬한다(서버 순서에 기대지 않는다). 상세 최근 공지 카드는 맨 앞 공지를 쓴다.
- 매핑: 상태 `RECRUITING`→open(모집중), `COMPLETED`→closed(모집완료), `PENDING`→pending(승인대기), `REJECTED`→rejected(반려). 상태 변경은 open·closed 만 보내고 closed 를 `COMPLETED` 로 보낸다(서버 명세에 `CLOSED` 는 없다). `CANCELED` 는 매핑하지 않는다. 카테고리는 서버 코드(`categoryCode`)를 그대로 쓰고, 이름은 `GET /api/communion/categories`(사용 중인 카테고리만, 노출 순서대로 `id`·`code`·`name`·`orderNum`)에서 찾는다.
- 목록 응답에 본문이 없어 카드 `description` 은 빈 문자열. 소모임·봉사 카드 모두 목록의 `schedule`·`location`(`CommunionDto`, 없으면 빈 글자)을 쓴다. 봉사 항목은 `linkedGroupId`(자기 id)로 상세에 연결.
- 상세 `GroupDetail.kind` 는 서버 `type`(`VOLUNTEER`→service, 그 밖→group). 봉사 상세·멤버 화면은 이 값으로 문구와 보이는 칸을 바꾼다.
- 봉사 날짜·시간은 서버에 칸이 없어 `schedule` 에 `2026.12.24 (목) 오후 2:00 ~ 오후 5:00` 모양 글자로 보낸다(`src/lib/volunteerSchedule.ts`). 수정할 때 이 모양이면 다시 날짜·시작·끝 시간으로 읽고(끝 시간이 없던 옛 모양도 읽는다), 다른 글자(관리자가 쓴 것)면 새로 고르기 전까지 그대로 둔다. 봉사는 카테고리를 고르지 않고 서버 목록의 "기타"(없으면 마지막)를 보낸다.
- 개설·수정 입력(`GroupInput`·`GroupUpdateInput`)과 상세(`GroupDetail`)에 `schedule`·`location`(선택, 없으면 빈 글자)·`requiresApproval` 이 있다. 개설은 빈 일정·장소를 보내지 않고, 수정은 지운 값을 반영하려고 빈 글자로 보낸다.
- 희망 담당자: 후보 `GroupManagerCandidate`(`userId`·`userName`·`mokjangName`, 목장 없으면 빈 글자). 개설 입력 `GroupInput.desiredManager` 는 `{ kind: "member", ...후보 }` 또는 `{ kind: "name", name }`. 개설 본문에 회원이면 `desiredManagerId`(userId), 직접 입력이면 `desiredManagerName`, 없으면 둘 다 보내지 않는다. 수정(`PUT`)에는 없다.
- 멤버(`GroupMemberDetail.status`): `PENDING`/`APPROVED`/`REJECTED` → pending/approved/rejected, 값이 없으면 approved. 상세 `members`·참여 여부는 approved 만, 승인 대기는 `pendingMembers`(서버가 소모임장에게만 준다).
- 내 신청 상태: 상세 `myMemberStatus`(null/PENDING/APPROVED/REJECTED) → `GroupDetail.myApplicationStatus`(null/pending/approved/rejected). 상세 `isLeader` 가 true 면 소모임장으로 본다(없으면 `leaderId` 비교).
- `isLeader`/`isJoined` 는 `leaderId`·멤버 `userId` 를 `authStore` 현재 사용자와 비교해 만든다. 상세 멤버는 소모임장을 맨 앞에 둔다.

## 결정 사항 (지금 유효한 것만)

- **소모임과 봉사는 하단 탭을 따로 둔다** — 봉사는 일회성 신청이라 찾는 목적과 화면 내용이 다르다. 한 탭 안에서 나누면 봉사가 가려진다.
- **카테고리는 서버 목록이 기준이다** — 목록 필터 칩·개설/수정 선택지를 서버 카테고리 목록으로 그린다. 관리자가 추가·이름 변경·비활성하면 앱 수정 없이 반영된다. 앱이 모르는 코드의 모임도 버리지 않는다. 목록을 아직 받지 못했거나 실패하면 기본 5개(`WORSHIP_STUDY`/`PRAYER`/`HOBBY_CULTURE`/`SPORTS_HEALTH`/`OTHER`)로 대신한다.
- **개설 화면 카테고리는 큰 칸(`CategoryTiles`), 미리 골라 두지 않는다** — 개수가 서버에 따라 달라져 한 줄 가로 스크롤이면 잘려 보이고(BUG-43), 미리 골라 두면 읽지 않고 넘겨 엉뚱한 카테고리로 올라간다. 고르지 않으면 다음 단계로 가지 않는다. 수정 중인 모임의 카테고리가 지금 쓰지 않는 것이면 그 칸도 남겨 고른 상태를 보인다.
- **일정·장소는 선택 입력** — 서버가 선택 필드라 비워도 개설된다. 빠른 선택 칩(일정 4개·장소 3개)을 두고, 상세에는 값이 있을 때만 보인다. (#301)
- **소모임·봉사에는 사진이 없다** — communion API 에 이미지 필드가 없고 앞으로도 두지 않는다. 목록 카드는 썸네일 자리 없이, 상세는 대표 사진 영역 없이 일반 상단 바로 그린다. 개설 폼에도 사진 입력이 없다.
- **목록은 모임마다 누르기 카드 한 장** — 배지(상태·카테고리) → 이름 → 일정·장소 한 줄 → 삶공부와 같은 얇은 인원 막대와 그 아래 글(`N / M명` · 파란 `K자리 남음`, 정원이 찼으면 `자리가 없어요`, 모집이 끝난 모임은 남은 자리를 숨긴다). 일정·장소가 둘 다 비면 그 줄을 그리지 않는다. 상세에 들어가지 않고 언제·어디서·남은 자리로 고르게 하려는 것이다.
- **승인대기·반려는 내 소모임·내 봉사에서만 보인다** — 공개 목록에서는 빼고, 내 소모임·내 봉사에 배지(승인대기 warning·반려 danger)로 보인다. 상세에서는 참여와 소모임장의 모집 상태 변경을 막는다.
- **소모임·봉사는 승인 없이 바로 가입·신청한다** — 개설·수정 폼에 고르는 칸을 두지 않고 `requiresApproval` 을 항상 `false` 로 보낸다. 예전에 승인을 켠 모임은 수정해서 저장할 때 꺼지고, 그 전까지는 승인 흐름이 그대로 동작한다. 승인을 켠 모임은 버튼이 "가입 신청하기"이고, 신청하면 안내 후 내 신청 상태(`myMemberStatus`)로 화면을 그린다. 끈 모임은 즉시 가입. 두 경우 모두 버튼을 누르면 확인 창("가입 신청할까요?"/"소모임에 참여할까요?")을 먼저 띄우고, 확인해야 `POST /join` 을 보낸다. (#317)
- **승인 대기 중이면 "가입 신청 취소"** — 버튼 위에 "가입 신청을 보냈어요…" 안내, 확인 창 뒤 `DELETE /{id}/apply`. 반려된 신청은 안내와 함께 "다시 신청하기"(서버가 REJECTED 를 PENDING 으로 되돌린다). 참여·탈퇴·신청 취소 실패는 `communionApiErrorMessages` 앱 문구로 보이고 상세를 다시 읽는다. 이미 신청함(`COM014`)·취소할 신청 없음(`COM016`)은 실패가 아니라 성공으로 보고 지금 상세를 보인다. `COM017` 은 이미 승인돼 취소 불가(나가기 안내). (#350)
- **상세 순서는 보는 사람에 맞춘다** — 가입한 분(소모임장 포함)에게는 이름 바로 아래 강조 카드로 최근 공지(`notices[0]`)를 먼저 두고, 누르면 공지 목록으로 간다. 공지가 없으면 섹션용 빈 상자(소모임장에게는 `공지 쓰기`). 그 아래 소개 → 정보(보기 카드) → 멤버. 가입 전에는 공지를 보이지 않고 소개 → 정보 → 멤버만, 승인 받는 모임이면 가입 버튼 바로 위에 "소모임장이 승인하면 참여돼요." 한 줄.
- **소모임장 동작은 '소모임 관리' 시트 하나** — 아래 고정 보조 버튼 `소모임 관리` 를 누르면 수정·공지 관리·멤버 관리·모집 마감/다시 모집·소모임장 이관·삭제를 고른다. 삭제는 맨 아래 빨간 글자, 확인 창은 시트가 다 닫힌 뒤 띄운다(iOS Modal 겹침 방지). 모집 마감·다시 모집도 확인 창을 거치고, 상단 상태 배지는 보기만 한다(눌러서 바뀌면 실수로 마감된다).
- **승인·반려는 멤버 화면 '가입 신청' 탭에서** — 소모임장 상세에 "가입 신청 N명" 배너, 신청마다 보기 카드 아래 반 칸씩 큰 `반려`(보조)·`승인`(주) 버튼(`PUT /{id}/members/{userId}/status`). 대기 신청자는 멤버 수에 넣지 않는다.
- **공지 삭제는 수정 폼의 저장 버튼 아래** — 닫기(✕) 옆 작은 글자를 없애고 빨간 글자 버튼 `공지 삭제`(확인 창)로 옮겼다. 상세에서는 공지를 고치거나 지우지 않는다.
- **소모임장은 탈퇴할 수 없다** — 서버가 거절하고(`COM008`) "먼저 이관해주세요" 를 안내한다. 모집이 끝난 모임은 화면에서 참여 버튼을 막고 서버도 거절한다(`COM006`). 정원 초과는 서버에 전용 코드가 없어 공통 오류(`COMMON002`)로 오므로, 그때만 상세를 다시 보고 자리가 없으면 "자리가 모두 찼어요" 를 보인다.
- **이관은 `PUT /api/communion/{id}/leader`** — 본문은 `newLeaderUserId` 하나. 기존 방장은 일반 멤버로 남고 상세·멤버·목록 쿼리를 다시 읽는다. `COM003`/`COM011`/`COM012` 는 토스트 문구로 보인다. (#197)
- **입력 제한은 서비스에서 검증한다** — 소모임명 2~20자, 설명 5~200자, 정원 2~100명, 공지 제목 30자·내용 500자.
- **봉사 인원은 개설자(담당자)를 빼고 센다** — 서버 `maxParticipants`·`currentParticipants` 는 개설자를 포함하고 최소 2명이다(`@Min(2)`). 봉사 개설은 `필요한 인원`(개설자 제외, 1~99명)을 받아 +1 해서 보내고, 수정 화면·상세·목록 카드는 −1 해서 `신청 N / 필요 M명` 으로 보인다(남은 자리는 같다). 1명만 필요한 봉사도 열 수 있게 하려는 것이다. 소모임은 개설자도 멤버라 그대로 포함해 센다.
- **모집 인원은 −/+ 로 조절한다** — 소모임·봉사 개설 모두 공용 `CapacityStepper`: 한 번 누르면 1명, 꾹 누르면 계속 바뀌고, 가운데 숫자는 직접 입력(숫자만)한다. 미리 정한 인원 칩은 두지 않는다.
- **카테고리 필터는 전체 목록에만 적용** — `내 소모임` 은 가입한 모임 전체를 유지한다. 필터·세그먼트는 route query 로 보존해 상세에서 돌아와도 유지된다.
- **검색은 `전체` 에서만 한다** — 서버 `/my` 에 검색 조건이 없다. `내 소모임`·`내 봉사` 에서 검색을 누르면 `전체` 로 옮겨 연다. 검색하는 동안 세그먼트 자리에 검색칸을 놓아 목록이 밀리지 않게 하고, 닫으면 원래 목록으로 돌아간다. 찾은 말이 남지 않게 검색 결과는 기기에 저장하지 않는다.
- **희망 담당자는 가운데 팝업으로 찾는다** — 개설 창(바텀시트) 위에 시트를 겹치지 않는다. 팝업은 키보드에 가리지 않게 위쪽에 두고, 뒤로가기는 팝업만 닫는다. 자동완성 없이 이름 전체 + [검색]. 결과는 `이름 · 목장`, 누르면 고르고 닫힌다. 검색한 뒤에만 "찾는 분이 없나요? '이름'으로 입력하기"로 직접 입력을 허용한다. 폼에는 `홍길동 · 은혜목장` 또는 `홍길동 (직접 입력)` 과 ✕(지우기)를 보인다.
- **수정 폼은 서버 상세로 채운다** — `id` 가 없으면 빈 개설 폼이다.
- **봉사는 일회성이라 소모임과 화면이 다르다** — 성도도 앱에서 봉사를 개설한다(봉사 탭 `봉사 개설`). 개설은 소모임과 같은 두 단계다: 1단계 봉사 이름·봉사 내용 → 2단계 날짜·시작~끝 시간·장소(필수)·필요한 인원·신청 승인. 시간은 하단 시트의 숫자 바퀴(오전/오후·시·10분 단위)로 굴려 고르고 [확인]으로 넣는다. 시작을 고르면 끝은 2시간 뒤로 채우고(그날 안에 못 채우면 비운다), 끝은 시작보다 늦어야 한다. 지난 날짜로는 개설하지 않는다(수정에서 원래 날짜를 그대로 두는 것은 된다). 칸 아래에 `오후 2:00부터 오후 5:00까지 · 3시간` 을 보인다. 상세는 성도에게 담당자·날짜·시간·장소·모집(`신청 N / 필요 M명 · K자리 남음`)·봉사 내용과 `봉사 신청하기`만 보이고, 공지·멤버 목록은 없다. 신청 뒤에는 "신청했어요" 안내와 `신청 취소`(승인 전 `DELETE /apply`, 확정 뒤 `DELETE /leave`). 담당자(개설한 사람)에게는 신청자 명단(최대 3명 + 전체보기)과 `봉사 관리` 시트(수정·신청자 관리·모집 마감·삭제, 공지·이관 없음)가 있다.

## 미결

- 소모임 삭제 시 다른 멤버 참여 기록이 남아 있으면 서버 400 (#318)
- 봉사 시간이 글자로만 저장돼 지난 봉사 자동 마감·마감 가까운 순 정렬을 못 한다. 서버에 시작·끝 시각 `startAt`·`endAt`, 신청 마감 = `startAt`, 봉사 목록 `startAt` 오름차순 정렬을 요청했다 (#533)

## 코드 위치

- 화면: `app/(tabs)/group/`, `app/modal/group-new.tsx`, `app/modal/volunteer-new.tsx`
- 데이터: `src/services/group*`, `src/hooks/useGroups.ts`, `src/types/group*`
- 오류 문구: `src/constants/apiErrorMessages.ts` (`COM*`)
- 계약 검사: `scripts/api-contract/group.mjs`

## 의존성 · 관련 ADR

- common 의 UI 컴포넌트, `queryKeys`, `queryClient`
- auth 의 현재 사용자(`authStore`) — 소모임장·가입 여부 판정
- [ADR 0003 — MVP 범위는 Notion 최신 정의 우선](../adr/0003-mvp-scope-notion-first.md)
- [ADR 0004 — Notion v1 범위와 Expo Dev Client 기준](../adr/0004-notion-v1-dev-client-scope.md)
