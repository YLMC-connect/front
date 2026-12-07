# life-study (삶공부)

> 기록 성격: 도메인 컨텍스트 | 담당 Phase: P5/P7

## 한 줄 요약

성도가 삶공부 과정과 지금 신청 가능한 기수를 확인하고 수강 신청하며, 자신의 수료 기록을 확인합니다.

## 현재 동작

- 하단 `삶공부` 탭 루트(`/life-study`)는 세그먼트 3개(신청 가능 · 전체 과정 · 내 수강)로 나뉜다. 신청 가능·전체 과정 위에는 필수 과정 진행 강조 카드(수료 수, 막대, 다음 추천, `수강 내역 ›` 링크)가 있다. `수강 내역 ›` 은 마이페이지로 나가지 않고 같은 화면의 내 수강 세그먼트로 바꾼다. 수료가 0이면 빈 막대 대신 "아직 수료한 과정이 없어요" 를 보인다. 탭을 다시 누르면 신청 가능으로 돌아간다. 당겨서 새로고침을 지원한다.
- 과정 목록은 `필수 과정` · `선택 과정` 두 묶음(필수 먼저)으로 나눈 누르기 카드다: 이름 · `N주 · 강사` · 신청 가능은 `MM.DD까지 신청 · N자리 남음`, 전체 과정은 수료한 과정 이름을 회색으로 하고 "수료했어요". 묶음 안에서는 신청 마감이 가까운 과정이 위로 오고, 마감일 없는 과정은 원래 순서로 뒤에 둔다.
- overview 는 `GET /api/life-study`(전체 과정), `GET /api/life-study/cohorts`(신청 가능 기수), `GET /api/life-study/completions`(내 수료)를 함께 불러 합친다. 하나가 실패해도 나머지로 화면을 만든다.
- 내 수강은 마이페이지 수강 내역 `GET /api/mypage/activities/life-studies` 를 수강 중 · 신청 중 · 수료 순서의 카드 묶음으로 보여 준다. 맨 위 강조 카드에 세 묶음의 개수를 보인다. 수강 중 카드는 진도 막대(`progress` %, 왼쪽 글자 `week`)와 다음 수업(`nextClass`, 날짜는 `MM.DD`)·출석(`attendCount / totalClassCount`회)을, 신청 중 카드는 개강일과 서버 안내 문구(`description`)를, 수료 카드는 수료일·출석을 보인다. 값이 없는 줄은 그리지 않는다. 마이페이지 `/mypage/life-study-history` 와 같은 캐시를 쓴다.
- 과정 줄을 누르면 `/life-study/[id]` 상세로 push 된다. 신청 가능 줄은 `?cohortId=` 를 함께 넘긴다. 상세·신청 화면은 삶공부 탭 Stack 에 쌓이고 뒤로가기로 목록에 돌아간다. 내가 수강 중·신청 중·수료한 기수로 열면(내 수강 카드 등) 배지가 그 상태로 바뀌고, 내 수강 카드(기수·기간, 진도 막대, 다음 수업, 출석)를 정보 카드 위에 보인다. 수강 중·수료 기수와 내가 맡은 담당 기수(`cohorts/managed` 에 있는 기수)는 신청 버튼을 두지 않는다. 내 수강 정보는 내 수강 탭과 같은 캐시다.
- 상세는 2칸 격자 보기 카드(강사 · 일정 · 정원+남은 자리 · 마감+신청 기간 · 장소 · 교재, 라벨 위·값 아래)와 안내 상자(대상 · 조건), `N주차` 커리큘럼을 그린다. 커리큘럼은 3주까지만 보이고 `전체 보기` 글자 버튼으로 편다. 서버 `lessonName` 앞의 주차(`1주 - `)는 떼고 보인다. 일정은 개강일(`lifeStudyDate`)과 수업 요일(`yoil`, 0=일 ~ 6=토)로 만든다. 기수 상세 `GET /api/life-study/cohorts/{id}` 로 신청 여부(`applied`)를, 과정 상세 `GET /api/life-study/{id}` 의 `lessons[]` 로 커리큘럼을 그린다. 과정이 없거나 커리큘럼이 비면 공통 `<Empty />` 를 보여준다.
- 모집 중인 기수가 있을 때만 하단 `[수강 신청하기]` 가 보인다. 마감(신청 종료일 `endDate`)과 남은 자리(정원 − 신청 인원)는 요약 카드의 마감·정원 칸에 있다. 이미 신청했으면 비활성 상태로 "이미 수강 신청한 과정이에요" 를 보여준다.
- 수강 신청(`/life-study/apply`)은 `POST /api/life-study/cohorts/{cohortId}/attend` 에 빈 바디 `{}` 를 보낸다. 서버에서 `userYear`·`userFaithYears`·`userPart` 가 선택 항목이 되어 앱은 이 입력을 받지 않는다. 화면은 신청서 보기 카드 한 장(과정명 크게, 신청 기간 · 정원 · 조건 · 신청자 · 연락처 라벨-값 줄)과 수강 약속 강조 카드(카드 전체가 체크 칸)이며 미동의로 시작한다. 약속 전에는 `동의하고 신청하기` 버튼이 흐리고, 동의 칸 바로 아래에 "약속에 체크하면 신청할 수 있어요" 를 적는다. 신청에 성공하면 상세로 돌아가 "수강 신청했어요" 토스트를 보인다.
- 내 수강 맨 위에는 내가 팀장인 진행 중 기수를 `담당 기수` 로 묶어 보인다(`GET /api/life-study/cohorts/managed`). 없으면 묶음이 없다. 줄을 누르면 `?cohortId=` 를 붙여 상세로 간다.
- 상세는 기수 상세의 `canManageAttendance` 가 true 면 아래 버튼 자리에 `수강 신청하기` 대신 `출석체크` 버튼을 보인다(출석을 맡은 사람은 신청할 일이 없다). 신청 기간이 끝난 기수도 `cohortId` 로 들어오면 기수 상세로 강사·일정·정원을 채운다.
- 출석체크(`/life-study/attendance?cohortId=`)는 수업일 목록 `GET /api/life-study/cohorts/{cohortId}/classes` 로 오늘까지 진행한 정규 수업만 주차 칩으로 보이고, 처음에는 가장 최근 수업을 고른다. 칩 아래 강조 카드에 `출석 n / m명` 과 안 온 분 수를 보인다. 출석부 `GET /api/life-study/classes/{classId}/attendance` 의 수강생 줄(이름순 고정) 전체를 누르면 `PUT .../attendance/user` 로 한 명씩 출석·취소한다. 출석한 줄은 옅은 초록 바탕 + ✓ 출석함. 저장 중에는 그 줄만 잠기고 다른 수강생은 바로 누를 수 있다. 첫 수업 전이면 "아직 수업 전이에요" 만 보이고, 기수 없이 열면 `상세로 돌아가기` 를 보인다.
- 내 수료 기록은 마이페이지 `/mypage/life-study-history`(mypage 도메인)에서 본다. 비어 있으면 `과정 보기` 로 삶공부 탭에 간다.

## 데이터 타입

- 화면 모델은 `LifeStudyOverview { path, openCourses, courses }`. 과정 항목은 `LifeStudyOverviewCourse`(`id`, `cohortId?`, `kind: required | optional`, `weekCount`, `status?` 등).
- 과정 상태 매핑: 전체 과정(`courses`)은 내 수료 기록에 그 과정 ID 의 `completedAt` 이 있으면 `completed`, 없으면 `pending`(상세 배지 "미수료")이다. `recommended`("추천")는 신청 가능 기수(`openCourses`)에만 붙는다. 신청 가능 카드는 상태 대신 "신청 기간" 배지를 보인다.
- 학습경로 `path` 는 `required: true` 과정 수와 그중 수료한 수로 계산하고, 다음 추천은 아직 수료하지 않은 첫 필수 과정이다. 전체 과정 응답이 없으면 비운다.
- 기수 → 과정 매핑: 신청 가능 과정의 `id` 는 기수의 `lifeStudyId`, `cohortId` 는 기수 `id`. 정원은 `userNum`, 신청 인원은 `appliedCount`, 신청 기간은 `startDate ~ endDate`(마감일 `applicationEndDate` = `endDate`), 개강일은 `lifeStudyDate`, 수업 요일은 `yoil`.
- `totalClassCount` 는 휴강을 뺀 정규 수업 횟수라 주 수(`weekCount`)로 쓰지 않는다. `attendCount` 는 출석 횟수라 현재 회차·수강 회차로 쓰지 않는다.
- 출석: 수업일 `LifeStudyClassDto`(`classNum` 은 정규 수업만 1..N, 휴강 null · `classStatus` 1 정규 / 2 휴강), 출석부 `LifeStudyAttendanceRosterDto`(`students[]` 의 `attended`·`attendCount`, `totalClassCount`). 담당 기수는 신청 가능 기수와 같은 `LifeStudyCohortDto` 를 `overviewCourseFromCohort` 로 바꿔 쓴다.
- API DTO 는 `src/types/lifeStudyApi.ts`, 화면 모델은 `src/types/lifeStudy.ts`.

## 결정 사항 (지금 유효한 것만)

- **신청은 '지금 신청 가능한 과정'에서만 시작한다** — 과정 구분 없이 신청 화면으로 가던 플로팅 버튼은 없앴다. 요청한 기수가 신청 가능 목록에 없으면 다른 기수로 대신 신청하지 않고 "신청할 수 없는 과정이에요" 를 보인다.
- **신청 폼에 동기 입력란이 없다** — API 에 신청 동기 필드가 없어서다.
- **커리큘럼은 과정 단위 API 로 그린다** — 모집 중인 기수가 없어도 보이도록 `GET /api/life-study/{id}` 의 `lessons[]` 를 쓴다. 주차별 날짜·완료 여부는 API 에 없어 그리지 않는다. (#199)
- **API 에 없는 값은 지어내지 않는다** — 수료증 발급 여부는 계약에 없어 화면·타입에 두지 않는다.
- **출석은 앱에서, 수료는 관리자에서** — 팀장이 수업 현장에서 바로 출석할 수 있게 출석 API 만 연결한다. 수료 명단 API 는 쓰는 화면이 없어 두지 않는다.
- **출석 권한은 서버가 판단한다** — 버튼 노출은 기수 상세 `canManageAttendance` 만 보고, 클라이언트 역할로 거르지 않는다. 권한·미래 수업·휴강 오류(`LST012`·`LST013`·`LST016`)는 서버 메시지 코드대로 보인다.
- **출석 주차는 "오늘까지의 가장 최근 정규 수업"** — 12/1 1주차·12/8 2주차면 12/1~12/7 은 1주차, 12/8 부터 2주차. 날짜를 +7 로 계산하지 않고 수업일 목록으로 고른다(휴강·보강으로 간격이 바뀐다). 지난 주차는 칩으로 골라 고칠 수 있고, 아직 안 한 수업은 칩에 없다.
- **담당 기수는 4번째 세그먼트가 아니라 내 수강 안의 묶음** — 팀장은 소수라 모두에게 빈 탭을 보이지 않고, 사람마다 탭 수가 달라지지 않게 한다. 서버는 마지막 수업일 + 14일까지 목록에 남긴다(늦은 출석 정정).
- **출석 저장 응답은 저장한 사람 줄만 반영한다** — 여러 명을 연달아 눌러 응답 순서가 뒤섞여도 다른 줄을 예전 응답으로 덮지 않도록, `PUT` 응답 출석부에서 그 사람 줄과 `totalClassCount` 만 지금 출석부에 합친다. 다른 주차 출석부는 다시 받는다.
- **커리큘럼 주차는 앱이 붙인다** — 서버 `lessonName` 에 `1주 - ` 처럼 주차가 들어 있는 경우가 있어 앞의 주차 표기를 떼고 `N주차` 칸만 보인다. 떼면 비는 이름은 그대로 둔다.
- **출석부에 연락처를 보이지 않는다** — 응답에 `userPhone` 이 있지만 출석에 필요 없어 읽지 않는다.
- **내 신청 여부는 캐시로 믿지 않는다** — 관리자가 명단에서 빼면 서버의 `applied` 가 바로 바뀌므로 기수 상세는 화면에 들어올 때마다 다시 받고(`staleTime: 0`), 기기에도 저장하지 않는다. 예전 캐시 때문에 로그아웃해야 다시 신청할 수 있던 문제를 막는다.
- **모바일은 사용자용 화면만 둔다** — `/api/admin` 은 호출하지 않는다. (#128)
- **상세는 서버 데이터만** — route id 가 없거나 맞는 과정이 없으면 "과정 정보를 찾을 수 없어요" 빈 상태를 그린다. 고정 시안 문구는 두지 않는다.
- **API 계약 검사는 별도 명령** — `npm run test:api:contract -- life-study` 로 돌리며 `npm run validate` 에는 넣지 않는다.

- **삶공부에는 사진이 없다** — 서버에 이미지 필드가 없어 목록·상세·신청 모두 썸네일 자리를 두지 않는다(동행과 같음). 캔버스의 사진 hero·썸네일은 그리지 않는다.
- **목록에 승인 대기·수강 중 표시를 두지 않는다** — 기수 목록 응답에 내 신청 상태가 없다. 내 상태는 `내 수강` 세그먼트에서 본다.
- **수업 시간은 그리지 않는다** — API 에 시간 필드가 없어 일정은 개강일·요일·주 수만 쓴다.

## 미결

- (없음) — 신청 승인·수료증은 사용자 계약에 없어 서버 계약이 생기면 다시 본다.

## 코드 위치

- 화면: `app/(tabs)/life-study/` (출석체크 `attendance.tsx`)
- 출석 주차 고르기: `src/lib/lifeStudyAttendance.ts`
- 목록: `src/components/life-study/LifeStudyListScreen.tsx`, 표시 도우미: `lifeStudyFormat.ts`, 상세 부품: `src/components/life-study/detail/`
- 데이터: `src/services/lifeStudy*`, `src/hooks/useLifeStudyCourses.ts`, `src/types/lifeStudy*`
- 계약 검사: `scripts/api-contract/life-study.mjs`

## 의존성 · 관련 ADR

- common 의 UI 컴포넌트, `queryKeys`, `queryClient`, `apiClient`
- auth 의 역할 판별, mypage 의 수강 내역 화면
- [ADR 0004 — Notion v1 범위와 Expo Dev Client 기준](../adr/0004-notion-v1-dev-client-scope.md)
