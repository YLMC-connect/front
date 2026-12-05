# market (나눔)

> 기록 성격: 도메인 컨텍스트 | 담당 Phase: P1/P2/P7

## 한 줄 요약

성도끼리 물건을 무료로 나누는 글을 올리고, 상태를 바꾸고, 글쓴이와 1:1 댓글·답글로 이야기합니다.

## 현재 동작

- 나눔 탭(`/market`)은 `전체 / 내 나눔` 세그먼트(기본 `전체`, 예전 `status=sharing` 딥링크도 `전체`)와 카테고리 필터, 무한 스크롤 목록이다. 당겨서 새로고침을 지원하고, 우측 하단 `나눔하기` FAB 로 작성 화면(`/modal/market-new`)에 간다.
- 목록은 `GET /api/share`(`lastId`·`size` 커서, 선택 시 `categoryCode`), 내 나눔은 `GET /api/share/my` 로 받는다. 카테고리별로 목록 캐시를 따로 둔다.
- 카테고리 필터 칩·작성 폼 선택지·카드/상세 배지 이름은 `GET /api/share/categories`(노출 순서 `orderNum`)로 그린다. 10분 동안 다시 받지 않는다. 작성은 카테고리를 직접 골라야 한다(기본 선택 없음).
- 상세(`/market/[id]`)는 나눔 탭 Stack 에 push 되며 `GET /api/share/{id}` 와 `GET /api/share/{id}/comments` 를 함께 부른다. 사진이 여러 장이면 가로로 넘겨 본다.
- 작성자는 상세에서 수정·삭제(`DELETE /api/share/{id}`)와 상태 변경(`PUT /api/share/{id}/status`, 시트에서 나눔중·예약중·나눔완료 선택)을 할 수 있다. (#247)
- 댓글은 `POST /api/share/{id}/comments`(답글은 본문에 `parentId`), `PUT`·`DELETE /api/share/comments/{commentId}`. 답글·수정은 하단 입력창을 재사용하고('답글 취소'·'수정 취소' 칩), 삭제는 확인 후 진행한다. 등록·수정·삭제 뒤에는 상세를 다시 받는다.
- 댓글은 글쓴이와 댓글 쓴 사람만 본다. 글쓴이는 받은 댓글 전부, 다른 사람은 자기 댓글과 그 답글만 받는다(서버가 거른다). 댓글 머리에 누가 볼 수 있는지 자물쇠 안내를 둔다.
- 글쓴이는 새 댓글을 쓰지 못하고 받은 댓글의 '답글 달기'로만 대화한다(입력창은 답글 대상을 고르기 전까지 잠김). 다른 사람은 새 댓글과 자기 댓글의 답글을 쓸 수 있다.
- 작성은 `POST /api/share` multipart(제목·내용·카테고리·물품 상태·수령 장소·사진), 수정은 `PUT /api/share/{id}`. 수정 화면은 상세 조회 결과로 값을 채우고, 수정 여부는 `id` 파라미터로 정한다.
- 다른 사람 글은 상세 상단 오른쪽 ⋯ 메뉴의 '신고하기', 다른 사람 댓글은 ⋯ 로 신고 시트를 연다(`ReportSheet`, 대상 `SHARE`·`SHARE_COMMENT`). 내 글·지운 댓글에는 두지 않는다.

## 데이터 타입

- 화면 모델: 목록 `MarketOverviewItem`(`thumbnailUrl?`, `status`, `category`, `authorName`, `isMine`), 상세 `MarketDetail`(`images?`, `imageItems?`, `location?`, `comments`). 작성 입력 `MarketInput`, 수정 입력 `MarketUpdateInput`.
- 댓글 `MarketDetailComment`: 최상위 댓글이 `replies`(등록순)를 갖고, 답글은 `parentId` 를 갖는다(깊이 1). `isPostAuthor` 는 댓글 쓴 사람 id 가 글쓴이 id 와 같을 때. 서버 DTO 는 `parentId`·`deleted`·`replyCount`·`replies`. 댓글·답글은 300자까지(`MARKET_COMMENT_MAX_LENGTH`).
- 상태 `SHARE_STATUS`: AVAILABLE → `sharing`, RESERVED → `reserved`, COMPLETED → `done`. 물품 상태 `SHARE_ITEM_STATUS`: NEW/USED/DAMAGED → 새것/사용감 있음/파손 있음. 카테고리는 서버 코드(`categoryCode`) 문자열 그대로 쓰고(`MarketCategoryCode`), 이름은 카테고리 목록(`MarketCategoryOption` = `code`·`name`)에서 찾는다. 상세도 `categoryCode` 를 갖는다.
- 목록 DTO 에는 작성자 이름 `authorName` 이 오고, 사진은 대표 1장만 `imageUrl`(없으면 null)로 온다. 목록·상세 작성자 칸은 `authorName` 을 쓰고, 없는 옛 응답만 `authorId` 로 대신한다. `imageUrl` 을 썸네일로 그리며 없으면 `thumbSeed` 기반 `VisualThumb` 를 그린다.
- `isMine` 은 `authorId === 현재 사용자 id`. `GET /api/share/my` 결과는 모두 `isMine: true`.
- 상대 경로 사진 URL 은 `readApiUrl()` origin 을 붙여 해석한다. DTO 는 `src/types/marketApi.ts`, 화면 모델은 `src/types/market.ts`.

## 결정 사항 (지금 유효한 것만)

- **카테고리는 서버 목록이 정한다** — 앱이 모르는 코드의 글도 버리지 않고, 목록에 없는 코드(비활성 등)는 이름 배지만 숨긴다. 카테고리 목록을 못 받으면 작성 폼에 다시 시도를 보인다. (#312)

- **세그먼트는 누가 올렸는지 하나로만 나눈다(`전체 / 내 나눔`)** — 예전 `나눔중` 세그먼트는 상태 기준이라 기준이 섞였고, `전체` 에서 끝난 나눔이 이미 맨 아래로 모여 차이가 작아 뺐다. 카테고리는 화면에서 거르고, 받은 페이지에 맞는 글이 없으면 다음 페이지를 이어 받는다.
- **내 나눔은 `GET /api/share/my` 로 조회한다** — 전체 목록의 `isMine` 필터가 아니라 전용 엔드포인트에 커서와 카테고리만 보낸다. 상태는 보내지 않아 세 상태를 함께 본다. (#195)
- **수정 시 사진은 `keepImageIds` 로 유지한다** — 남은 서버 사진 id 를 순서대로 보내고, 목록에 없는 서버 사진은 서버가 지운다. 새 사진이 있으면 multipart, 없으면 JSON 으로 보낸다. (#299)
- **수령 장소(`location`)는 등록·수정 모두 보낸다** (#295)
- **사진은 업로드 직전 긴 변 1600px·JPEG 0.8 로 줄인다** — `resizeImageForUpload`(`expo-image-manipulator`)로 변환하고 실패하면 원본을 올린다. 피커는 quality 기본값(1)이라 압축은 이 한 번뿐이다.
- **사진은 1장 이상 필수, 최대 5장** — Notion 운영 정책. 제목 30자, 상세 설명 5~500자.
- **무료 나눔만 다룬다** — 가격·결제는 범위 밖이다.
- **목록 상태는 사진 왼쪽 위 배지 하나로만 보인다** — 당근마켓처럼 예약중·나눔완료면 썸네일 안 왼쪽 위에 반투명 어두운 바탕(`photoBadge`) + 흰 글자 배지를 올리고, 나눔중은 표시하지 않는다. 사진 전체를 덮는 덮개나 다른 자리의 상태 글자는 두지 않는다. 나눔완료 줄은 부르는 쪽이 `opacity.soft` 로 흐린다.
- **'전체'에서는 끝난 나눔을 맨 아래로 모은다** — 나눔완료 글은 받은 목록 끝의 '끝난 나눔' 묶음에 따로 보여, 아직 받을 수 있는 물건을 먼저 고르게 한다. 서버 정렬을 바꾸지 않고 받은 페이지 안에서 나누므로, 다음 페이지를 받으면 새 나눔중 글은 위 묶음에 붙는다. '내 나눔'은 묶지 않는다.
- **목록 머리글은 다른 탭과 같은 제목 + 소제목** — 목록 아래는 떠 있는 `나눔하기` 버튼 위치·높이만큼 비운다.
- **상세 본문은 당근형으로 둔다** — 글쓴이 한 줄(아래 얇은 선) → 제목 → '카테고리 · 물품 상태 · 시간' 회색 한 줄 → 줄 간격을 넓힌 본문. 배지 줄을 두면 제목보다 먼저 보여 뺐고, 예약중·나눔완료는 사진 위 표시와 안내 띠가 알린다.
- **댓글은 말풍선 없이 평평한 줄** — 아바타 + '이름 · 시간' + 본문, 아래 '답글 달기 · 수정 · 삭제' 작은 글자(인스타·당근 동네생활 방식). 답글은 원 댓글 아래 들여 쓴다. 글쓴이가 쓴 댓글·답글에 '작성자' 표시를 붙인다.
- **나눔 대화는 채팅 대신 댓글 하나 = 글쓴이와의 1:1 대화방** — 최상위 댓글을 다른 사람에게 보이지 않게 하고, 대화는 답글로 잇는다. 답글에 답글을 달아도 같은 최상위 댓글 아래 붙는다(서버가 처리). 그래서 '답글 달기'는 최상위 댓글에만 둔다.
- **지운 최상위 댓글은 답글이 남아 있으면 '삭제된 댓글이에요'로 남긴다** — 대화가 끊기지 않게 서버가 소프트 삭제한다. 그 댓글에는 답글을 더 달 수 없어 '답글 달기'를 숨긴다. 답글까지 모두 지우면 서버가 함께 정리한다. 댓글 수는 지운 것을 빼고 답글까지 센다.
- **상세 사진 위에는 '뒤로' 알약과 ⋯ 원만, 사진을 지나면 상단바가 서서히 깔린다** — ⋯ 는 내 글이면 관리(수정·상태 변경·삭제), 남의 글이면 신고 메뉴를 연다. 동작이 하나뿐이어도 같은 버튼·메뉴로 둬 내 글과 남의 글 모양을 맞춘다. 사진 위에서는 반투명 어두운 알약(`photoBadge`) 위 흰 글자·아이콘으로 밝은 사진에서도 읽히게 한다. 사진 끝 상단바 높이만큼 스크롤하는 동안 화면 배경색 상단바(상태 바 자리 포함)가 서서히 나타나고, 알약 바탕은 빠지며 글자는 본문색으로 바뀐다. 한 번에 바뀌면 버튼이 덜컥거려 보여 스크롤 양에 맞춰 바꾸고, 버튼 자리·크기는 그대로 둔다(공통 상단바 뒤로 버튼과 같은 자리, 알약은 여백만큼 바깥으로). 제목은 넣지 않는다.
- **작성·수정 폼만 섹션마다 흰 카드에 담는다** — 순서는 사진 → 제목 → 카테고리 → 물품 상태 → 상세 설명 → 수령 장소. 다른 작성 화면(기도제목·소모임 개설 등)은 카드 없이 둔다.

## 미결

- 사용자 차단 API 가 없어 차단한 사람 글 거르기를 못 한다(#505).

## 코드 위치

- 화면: `app/(tabs)/market/`, 작성·수정: `app/modal/market-new.tsx`
- 상세 부품: `src/components/market/detail/`
- 데이터: `src/services/market*`, `src/hooks/useMarket.ts`, `src/types/market*`
- 사진 축소: `src/lib/resizeImage.ts`, 계약 검사: `scripts/api-contract/market.mjs` (`npm run test:api:contract -- market`)

## 의존성 · 관련 ADR

- common 의 UI 컴포넌트(이미지 선택 포함), `queryKeys`, `queryClient`, `apiClient`
- auth 의 현재 사용자(`isMine` 계산)
- [ADR 0003 — MVP 범위는 Notion 최신 정의 우선](../adr/0003-mvp-scope-notion-first.md)
- [ADR 0004 — Notion v1 범위와 Expo Dev Client 기준](../adr/0004-notion-v1-dev-client-scope.md)
