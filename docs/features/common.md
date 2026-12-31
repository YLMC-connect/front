# common (공통 인프라)

> 기록 성격: 도메인 컨텍스트 | 담당 Phase: P1/P6/P7

## 한 줄 요약

프로젝트 전반에서 공유하는 협업 규칙, 문서 체계, 공통 런타임/타입/설정의 기준을 관리합니다.

## 현재 동작

- Expo SDK 57(React Native 0.86) + Dev Client. 서버 데이터는 TanStack Query, 인증·UI 상태는 Zustand. 모든 도메인이 실제 HTTP API 를 쓴다(런타임 mock 없음).
- API origin 은 로컬 `.env` 의 `EXPO_PUBLIC_API_URL`. 없으면 `app.config.ts` 가 실패한다. 처음 실행 안내는 `docs/GETTING_STARTED.md`, `.env.example`.
- `apiClient` 는 `{ code, message, data }` envelope 에서 `data` 만 돌려주고, Authorization 헤더와 401 시 토큰 재발급 후 1회 재시도를 맡는다.
- 루트 탭은 홈/나눔/소모임/봉사/더보기 5개, 상세는 각 탭의 중첩 Stack(`slide_from_right`, 배경 `theme.colors.bg`). MY(`app/mypage`)·`dawn`·등록 모달은 탭 밖 루트 Stack 에 있다.
- 루트 탭 목록은 glass sticky 헤더 + `StickyHeaderScreen`. 당겨서 새로고침 표시는 사용자가 직접 끌어내렸을 때만 보이고(iOS 는 `RefreshIndicator`, Android 는 기본 스피너를 앱 색으로. Android 는 기본 스피너를 투명 색으로 숨길 수 없어 함께 쓰면 둘이 겹친다), 인터넷이 끊기면 `OfflineBanner` 를 띄운다.
- 하단 고정 CTA 는 `FloatingBottomBar`(그라데이션 배경, Safe Area 바닥 인셋 자동 계산, 본문은 `FLOATING_BOTTOM_BAR_INSET` 만큼 비움)로 통일.
- React Query 캐시는 AsyncStorage 에 24시간 저장한다. 로그아웃·새 로그인 때 메모리·기기 캐시를 모두 지운다.
- 오류 리포트는 Sentry. `app/_layout.tsx` 가 `initSentry()` 를 부르고, 서버 응답 형식 오류(`INVALID_RESPONSE`)는 `queryClient` 의 Query/MutationCache `onError` 가 보고한다.
- PR CI 는 `npm run validate`(typecheck·lint·format·test:scripts·test). 도메인별 Swagger 계약 검사는 `test:api:contract [-- <도메인>]`.

## 데이터 타입

- 공통 envelope `ApiResponse<T>` 는 `src/types/api.ts`. 회원 `Member` 와 서버 역할 `UserRole`(`ADMIN`, `USER`, `MANAGER_COMMUNION`, `MANAGER_SHARE`, `MANAGER_LIFESTUDY`, `MANAGER_PRAYER`)은 `src/types/common.ts`.
- 전체 설계는 [../../PLAN.md](../../PLAN.md) “🗃 데이터 타입 설계 > 공통”.

## 결정 사항 (지금 유효한 것만)

- **신고 대상·사유 코드는 앱이 정한다** — `POST /api/reports` 는 `targetType`·`reportReasonCode` 를 문자열 그대로 저장한다(사유 20자, 내용 255자). 대상은 `SHARE`·`SHARE_COMMENT`·`COMMUNION_NOTICE`, 사유는 `SPAM`·`ABUSIVE`·`OBSCENE`·`PRIVACY`·`OTHER`(`src/services/reportService.ts`). 기타는 내용을 적어야 보낸다. 신고 뒤 처리(숨김·관리자 확인)는 서버 몫이고 앱은 접수 알림만 보인다. 사용자 차단 API 는 없어 서버에 요청해 두었다(#505).
- **오류 기록(Sentry)에 이름·아이디를 싣지 않는다** — 콘솔 출력·요청 내용·사용자 정보는 빼고, 주소는 `?` 뒤와 회원 아이디를 지운다(`src/lib/sentry.ts`).
- **이어 받는 목록의 당겨서 새로고침은 첫 쪽만 다시 받는다** — `useFirstPageRefresh`. 실패하거나 연결이 없으면 보던 쪽을 그대로 둔다.
- **시간 초과는 한 번만 다시 시도한다** — 다른 네트워크·5xx 오류는 2회 재시도하지만, `TIMEOUT` 은 한 번에 15초를 기다리므로 1회만 다시 시도한다(최대 30초).
- **API origin 은 로컬 env 에만** — 실제 호스트를 코드·문서·`.env.example` 에 두지 않는다.
- **검증 기준은 Expo Dev Client** — Expo Go 아님. 웹(`npm run web`)은 브라우저 CORS 때문에 라이브 API 검증 대상이 아니다.
- **API client `format: "json"` 은 opt-in** — 기본은 envelope 의 `data` 만 반환. login 도 같은 envelope 다. envelope 가 없는 성공 응답만 `format: "json"`(예: `/api/auth/refresh`).
- **서버 역할은 원본 값으로 보존** — 프런트는 지금 역할로 메뉴·route 를 가르지 않는다. 실제 API 인가는 서버가 한다.
- **개인정보 쿼리는 기기에 저장하지 않는다** — `queryClient.ts` 의 `NON_PERSISTED_QUERY_KEY_PREFIXES`(`member`, `market` 의 목록·상세·내 나눔(글쓴이·댓글 실명), `group/detail`, `prayer` 전체, `mypage` 전체, 내 삶공부 기록·기수·출석)는 메모리에만 둔다. AsyncStorage 는 암호화가 없기 때문이다. 개인정보 쿼리를 새로 만들면 이 목록에 넣는다.
- **응답 해석은 화면이 쓰는 필드만 엄격** — mapper 는 화면이 쓰는 필드(id, 제목, 상태, 날짜 등)만 형식을 확인하고 나머지는 `null` 로 읽는다. 목록은 형식이 틀린 항목만 빼고, `reportResponseIssue({ source, reason })` 로 경로·필드 이름만 알린다(값·개인정보 금지). 응답 자체가 배열·객체가 아니면 `INVALID_RESPONSE`. 필드 읽기 함수(`isRecord`·`requireInteger`·`optionalString` 등)는 `src/lib/parse.ts` 하나에 두고 mapper 가 가져다 쓴다.
- **Sentry 는 배포 빌드에서만** — `__DEV__` 이거나 `EXPO_PUBLIC_SENTRY_DSN` 이 비면 켜지 않는다. 보고에는 쿼리 키 앞 두 조각·HTTP status·code 만 싣고 응답 본문·메시지·개인정보, 네트워크 오류·4xx 는 보내지 않는다. 화면 오류는 루트 `ErrorBoundary`(`AppErrorBoundary`)가 한국어 화면을 보이고 Sentry 에 남긴다(오류 경계가 잡은 오류는 전역 처리기로 가지 않기 때문). environment 는 빌드 변형. 기호 파일 업로드는 production 에서 실패하면 빌드를 멈춘다(#212).
- **앱 권한은 쓰는 것만** — iOS 는 사진 보관함(한국어 문구)·캘린더 쓰기만 둔다. 카메라·마이크·Face ID 는 쓰지 않아 플러그인에서 끈다. 새 권한을 쓰면 `app.config.ts` 에 한국어 목적 문구를 함께 넣는다.
- **앱 내부 업데이트는 expo-updates (ADR 0008)** — runtimeVersion 은 `appVersion` 정책이라 네이티브 모듈을 바꾸면 `version` 을 올린다. channel 은 development·preview·production. 빌드 번호는 빌드한 한국 시각(iOS `YYMMDDHHmm`, Android `YYMMDDHH`)으로 `app.config.ts` 가 정한다. `BUILD_TIME=YYMMDDHHmm` 으로 고정할 수 있다.
- **기본 검증은 `npm run validate`** — Maestro smoke(`maestro test .maestro/smoke.yml`)는 로컬에서 필요할 때만 돌리고 CI 에는 없다.
- **도메인 목록은 `.task-flow.conf`** — GitHub 라벨·`docs/features/` 파일 이름과 같은 이름을 쓴다.
- **탭 IA 는 홈/나눔/소모임/봉사/더보기** — MY 는 더보기의 이름 줄에서 진입. 보고 있는 탭을 다시 누르면 이동하지 않고 맨 위로 스크롤하고, 나눔·소모임·봉사는 세그먼트·카테고리 필터도 기본값(전체)으로 되돌린다(`useTabReselect`). 상세 화면에서 누르면 먼저 목록으로 돌아가고, 한 번 더 누르면 초기화된다. 다른 탭은 떠날 때 상태 그대로 연다 (#136).
- **늘어나는 기능은 더보기에** — 앞으로 늘어나는 기능은 더보기(`app/(tabs)/more.tsx`)에 카드로 더한다. 카드는 기능 이름과 내 상황(기도: 참여 중인 기도방·이번 주 참여율, 삶공부: 과정마다 주차·진도 막대·다음 수업, 두 과정까지)이고, 신청한 것이 없으면 없다고, 못 받았으면 소개 문구를 보인다. 카드가 뒤늦게 채워지며 늘어나지 않게 더보기 탭은 앱을 켤 때 미리 열어 두고(`lazy: false`), 받는 동안에는 같은 높이의 자리를 보인다. 카드 제목 줄 오른쪽에는 열리는 곳(`기도방 보기 ›`)을 홈의 `캘린더 ›` 와 같은 모양으로 적는다. 강조 카드는 기도 하나다. 활동 내역·자주 묻는 질문은 마이페이지에 둔다. 준비 중인 기능은 보이지 않는다. 설정 버튼은 따로 두지 않고 이름 줄에서 마이페이지로 간다. 기도·삶공부는 탭 없는 탭 화면으로 두면 활성 탭과 뒤로가기가 어긋나 루트 Stack 으로 옮겼고, 머리글 로고 자리에 뒤로 버튼을 둔다.
- **디자인 토큰은 디자인 시스템 v2 (ADR 0007)** — `design-system/tokens.json` 을 고치고 `node scripts/sync-design-tokens.mjs` 로 `src/constants/designTokens.json` 을 만든다(`test:scripts` 가 어긋남을 잡음). 색은 `theme.colors` v2 이름만, 글자는 `theme.typography` 6단계(display/title/heading/body/label/caption)만, 그림자는 `sm`·`md`·`lg`·`sheet`(+ Fab 전용 `fab`)만. 옛 이름 별칭은 없다.
- **화면 코드에 색을 직접 쓰지 않는다** — hex/rgba 를 쓰면 `no-raw-colors` 테스트가 실패한다. 토큰이 없는 반투명 오버레이만 사유와 개수를 적어 허용 목록에 둔다.
- **글자 크기는 본문 17 기준** — 6단계 display 30 · title 24 · heading 20 · body 17 · label 15 · caption 13. 노약자 사용자가 많아 iOS 본문 기준(17)에 맞췄다. 달력 칸처럼 폭이 아주 좁은 곳만 11 을 쓴다.
- **새로고침이 실패해도 보던 내용은 남긴다** — 화면 전체 오류는 `isQueryFailed`(받은 내용이 없거나 서버가 403·404·410 으로 답함)일 때만 보인다. 다음 쪽 받기 실패는 목록 끝 `LoadMoreFooter` 의 [다시 시도]로 알리고 저절로 되풀이하지 않는다. 처음 받는 중에 인터넷이 끊기면(`isQueryOffline`) 로딩·빈 화면 대신 오류를 보인다.
- **저장·삭제 중에는 창을 닫지 못한다** — `useStepForm` 의 `busy` 와 `ConfirmDialog` 의 `loading`. 닫아도 요청은 그대로 가서 저장됐는지 알 수 없게 되기 때문이다.
- **쓰던 글은 묻고 지운다** — 화면을 나가거나 다른 칸으로 옮겨 입력이 사라질 때는 확인 창을 먼저 띄운다. 여러 단계 글쓰기에서 빠진 칸은 그 칸 아래에 알리고 `StepFieldAnchor` 로 그 자리까지 올린다.
- **글씨 크기 설정은 시스템 배율 위에 앱 배율을 곱한다** — 기본 1 · 크게 1.15 · 아주 크게 1.3(`fontSizeStore`, AsyncStorage 저장). 아이폰 설정 글씨 크기는 RN 이 따로 곱한다. 앱 배율은 `AppText`·`Text`·`TextInput` 이 fontSize·lineHeight 에 곱하므로 이 셋만 쓰면 자동 적용된다. 고정 높이는 `useScaleHeightForFont`(시스템 × 앱)를 거친다. 둘을 곱한 값은 글자·높이 모두 2배(`MAX_FONT_SCALE`)까지만 커진다. 둘 다 최대로 두면 4배가 넘어 머리글이 화면을 덮기 때문이다. 크기 견본("가" 글자, 안내 시트의 크기별 예문)만 `scaleWithSetting={false}`.
- **글씨 크기는 노약자가 찾기 쉬운 세 곳에서 고른다** — ① 마이페이지 프로필 바로 아래 "가 / 가 / 가" 3칸(`FontSizePicker`, 누르면 바로 저장) ② 로그인 뒤 한 번만 뜨는 안내 바텀시트(`FirstFontSizePrompt`, 칸 대신 크기마다 그 크기로 쓴 예문 한 줄을 세로로 쌓은 목록 — `FontSizePicker layout="list"`, 고른 줄은 옅은 파랑 + ✓, 아래 꽉 찬 확인. 확인·닫기 시 `promptSeen` 기기 저장, 저장 값을 다 읽기 전엔 띄우지 않음) ③ 읽는 화면(새벽기도 말씀요약·일정 상세) 상단 바의 글씨 크기 버튼(`FontSizeButton` → 같은 3칸 시트). 따로 있던 설정 화면(`/mypage/font-size`)은 없앴고, 홈에는 두지 않는다.
- **글꼴·아이콘은 공통 컴포넌트가 고른다** — 글자는 `AppText` 나 `@/components/ui/text` 의 `Text`·`TextInput` 으로 그려야 굵기에 맞는 Pretendard 파일이 쓰인다(react-native `Text` 를 바로 쓰면 시스템 글꼴). 글꼴 파일은 iOS·Android 는 빌드할 때 앱에 넣고(`app.config.ts` 의 `expo-font`), 웹만 켤 때 읽는다(`fontAssets.web.ts`). 글꼴을 바꾸거나 더하면 앱을 새로 빌드해야 하고, 그 전 빌드에서는 시스템 글꼴로 보인다. 한국어 줄바꿈은 `AppText` 기본값 `lineBreakStrategyIOS="hangul-word"`. 아이콘은 `AppIcon`(Lucide).
- **스타일은 React Native StyleSheet + `theme` 단일 표준 (ADR 0006)** — Gluestack UI·NativeWind 는 쓰지 않는다. 공통 UI 는 `src/components/ui` 에 있고 `index.tsx` 가 barrel export 한다.
- **카드는 역할별 3가지만 쓴다** — `Card variant` 로 고르고 style 덧쓰기는 여백·안쪽 배치만 둔다. 모서리 16·안쪽 20(`theme.layout.cardPadding`) 은 셋 다 같다. view(기본, `onPress` 없음): 흰 바탕 + 1px `border`, 그림자 없음. press(기본, `onPress` 있음): 흰 바탕 + `shadow.md` + 오른쪽 › 20, 누르면 바탕 `surfaceSubtle`·0.97 축소 — 화면에 이미 화살표가 있으면 `chevron={false}`. accent: `primarySubtle` 바탕, 테두리·그림자 없음, 화면당 하나(홈은 오늘의 기도). 홈 큰 카드를 radius-xl + primary 바탕으로 두던 규칙은 없앴다. (#407)
- **끝난 항목은 일부러 흐리게 둔다** — 모집완료 카드는 `theme.opacity.disabled`(0.5), 나눔완료는 상세 본문만 `theme.opacity.soft`(0.8). 나눔 목록은 흐리지 않고 사진 덮개와 회색 글자로 알린다. 대비가 4.5:1 아래로 내려가는 것은 접근성 점검(#237)에서 확인 후 의도적으로 유지했고, 배지 글자로 상태를 함께 알린다.
- **날짜·달 넘김은 `PeriodStepper`** — "‹ 2026년 12월 ›" 처럼 둥근 테두리 화살표(44)를 글자와 함께 가운데에 모은다. 화면 끝 상단바 `‹ 뒤로` 와 헷갈리지 않게 하려는 모양. 넘길 곳이 없으면 그 화살표를 흐리게 막는다. 캘린더 달·말씀요약 날짜·날짜 선택기 달이 쓴다.
- **버튼은 역할 3단계 + 위험** — 높이·글자는 `variant` 가 정한다. 주(`primary`): 파랑 꽉 참 52·body 17, 화면당 하나. 보조(`secondary`·`outline`): 연한 파랑 채움(primary-subtle, 눌림 primary-200, 글자 primary-strong), 테두리 없음 48·label 15 — 테두리(outline) 모양 버튼은 쓰지 않는다. 바텀시트 취소 버튼도 같은 채움. 글자(`ghost`·`text`): 바탕 없이 파랑 15 + ›, 누름 영역 44 — 상세의 작은 행동(`DetailMiniAction`)·전체보기 류. 위험(`danger`)과 처리 중(점 세 개) 모습은 예전 그대로이고 `size`(md 44·dialog 48·lg 52)는 위험 버튼에만 쓰인다. 비활성은 모양 그대로 50% 흐림(`theme.opacity.disabled`, 위험은 예전 덮개). 비활성 이유는 Button 이 받지 않고, 화면이 알맞은 자리(입력칸 아래·섹션 위 안내)에 적는다.
- **확인 다이얼로그는 버튼을 세로로 쌓는다** — 폭 최대 320, 주 버튼(52, 꽉 참) 위 · 바탕 없는 취소 글자 버튼(44, › 없음, 보조 글자색) 아래. 위험 동작은 제목 위 경고 원 아이콘(48, danger-subtle) + 빨강 주 버튼. 제목 heading 20, 본문 body 17 본문색. 바텀시트(`RadioSheet`)는 버튼 두 개를 가로로 두고 둘 다 52 로 맞춘다.
- **움직임 규격** — 목록·카드 첫 등장은 `FadeInList` 로 목록 전체를 한 번에 투명도만 200ms(이동·순차 없음), 처음 붙을 때만. 바텀시트는 높이 200 이하 200ms · 그 위 300ms, 배경 200ms, 닫힘 180ms(exit). 스택 화면은 `useStackAnimation`(slide_from_right, 안드로이드 300ms). 동작 줄이기면 목록은 바로 보이고, 시트는 투명도만 120ms, 화면 넘어감은 fade 200ms.
- **머리글 글자가 시작하는 높이는 모든 화면이 같다** — 안쪽 화면 상단 바(`GlassTopBar`·`TopBar`, 높이 44)와 이미지 hero overlay 는 safe area 바로 아래. 탭 머리글은 제목 줄(32)을 그 44 의 가운데에 두도록 위 여백 6(`SCREEN_HEADER_TOP_PADDING`)이라, 탭과 상세를 오가도 제목 자리가 같다. 등록 바텀 모달(`presentation: "modal"`)은 safe area 대신 좌우 여백과 같은 20px.
- **안쪽 화면 상단 바는 반투명 유리(`GlassTopBar`)** — 상태 표시줄 바로 아래에 붙인다(위 여백 없음). 탭 머리글처럼 본문이 상단 바 뒤로 지나가며 흐려 보인다. 탭 머리글·고정 컨트롤·상단 바 모두 아래 가장자리 그라데이션 없이 유리 면만 둔다(유리 아래가 한 번 더 흐려 보여 뺐다). 여백·스크롤 값은 `useGlassTopBarScroll` 하나가 만든다: 본문 위 여백은 늘 paddingTop 이고, 당겨서 새로고침 스피너는 iOS·Android 모두 `progressViewOffset` 으로 상단 바 아래에 보인다(iOS `contentInset` 은 탭·마이페이지 같은 중첩 스택 안에서 적용되지 않아 첫 카드가 상단 바 뒤에 숨어 쓰지 않는다), 상단 바 아래 고정 탭·진행 막대는 `GlassTopBar` 안에 넣어 함께 흐리게 한다. 스크롤 안에 위에 붙는 탭(stickyHeaderIndices)이 있거나 상단 바와 본문 사이에 고정 칩이 있는 화면은 본문이 뒤로 지나가지 않게 둔다(`floating: false`). 단계형 글쓰기 창(`StepFormLayout`)은 진행 막대까지 유리 안에 넣고 바텀 모달이라 위 안전 영역 없이 20 만 비운다(`safeArea: false`). 사진 위 상단 바(나눔 상세)는 쓰지 않는다.
- **바닥 요소는 안드로이드 하단 시스템 바 위에 둔다** — 안드로이드는 화면이 제스처 막대·뒤로/홈 버튼 아래까지 그려져(edge-to-edge) 탭바·떠 있는 버튼·하단 고정 바·나눔 댓글 입력창과 본문 아래 여백에 시스템 바 높이(`useAndroidBottomInset`, 아래 여백은 `withBottomInset`)를 더한다. iOS 는 홈 막대 위로 떠 있게 그린 디자인이라 더하지 않는다. 바텀시트(`BottomSheet`)는 Modal 창이 시스템 바 아래까지 그려지는 Android 15 이상에서만 더한다(`useAndroidModalBottomInset`, 14 이하의 Modal 은 바 위에서 끝나 여백이 두 번 들어간다). 고르기 시트(`RadioSheet`)는 내용이 길면 내용만 스크롤하고 버튼은 바닥에 남긴다. 키보드가 올라오면 시트를 그 위로 올려 입력칸과 버튼이 함께 보이게 한다. 사진 보기는 그대로다.
- **당겨서 새로고침 스피너는 사용자가 당겼을 때만 켠다(`usePullRefresh`)** — `isRefetching` 을 그대로 넘기면 화면 복귀·저장 뒤 다시 불러오기에도 스피너가 켜지고 iOS 가 본문을 밀어 내린다.
- **화면 상태·알림 통일 규칙** — 처음 불러오는 중은 목록 `ListSkeleton`·상세 `Skeleton`(스피너는 버튼 안·짧은 동작만). 상세 화면은 로딩·오류·정상 모두 같은 `GlassTopBar`. 성공은 `Toast`, 실패는 제목 "{동작} 실패" 의 알림. 삭제·되돌릴 수 없는 동작은 `ConfirmDialog` danger, 확인 창 제목은 "~할까요?". 쓰던 내용이 사라질 수 있는 입력 화면은 닫을 때 확인. 글쓴이 관리 동작이 여러 개면 아래에서 올라오는 메뉴, 하나면 버튼 하나. 상세 제목에 "상세" 를 붙이지 않는다. 바텀 모달은 ×, 밀려 들어오는 화면은 ‹.
- **본문 세로 스크롤은 `PageScrollView`(FlatList 는 `NoScrollEdge` 로 감쌈)** — iOS 26+ 스크롤 가장자리 효과가 상단 바 유리 아래에 가로선처럼 비쳐 끈다. 화면 옵션 `scrollEdgeEffects` 는 화면이 열릴 때 이미 있던 스크롤에만 적용돼, 로딩 뒤에 그리는 스크롤에는 효과가 남는다. 그래서 스크롤마다 react-native-screens `ScrollViewMarker` 로 직접 끈다(실험 API 라 `src/components/ui/no-scroll-edge.tsx` 한 곳에서만 쓴다, Android 는 감싸지 않음). 새 화면도 유리 상단 바·탭 머리글 아래 본문 스크롤은 `ScrollView` 대신 이것을 쓴다.
- **화면 이동은 0.5초 잠금(앞으로·뒤로 따로)** — 빠르게 두 번 누르면 같은 화면이 두 번 쌓이던 문제를 막는다. `src/lib/navigationGuard.ts` 가 앱 시작 때 expo-router `router` 의 `push`·`navigate`(앞으로)와 `back`(뒤로)을 감싸, 잠금 중 호출은 무시한다. `useRouter()` 도 같은 `router` 라 화면마다 따로 막지 않는다. `replace`·`dismiss`·`navigation.dispatch` 는 로그인 전환·모달 닫기처럼 이어서 불러야 하는 경우가 있어 잠그지 않는다.
- **마이페이지에서 여는 탭 상세는 마이페이지 스택에** — 마이페이지에서 탭 경로(`/market/1`)로 바로 가면 마이페이지가 닫히고 탭 스택에 상세만 남아, 뒤로가기가 홈으로 가고 그 탭을 다시 눌러도 상세가 보인다. 그래서 나눔·소모임·봉사·기도방 상세(소모임 멤버·공지, 기도 응답 포함)와 삶공부 과정 소개·수강 신청·출석체크는 `app/mypage/<탭>/…` 에서 같은 화면을 다시 내보내 `/mypage/market/1` 처럼 마이페이지 스택에 쌓는다. 상세 안의 이동은 `useRouteBase()`(`src/lib/routeBase.ts`)로 앞부분을 붙이고, 삭제 뒤에는 마이페이지면 뒤로 간다. 탭 첫 화면(`/group` 등)으로 가는 것은 탭 전환이라 그대로 둔다. 기도·삶공부 첫 화면(`/prayer`·`/life-study`)은 루트 Stack 이라 지금 화면 위에 쌓인다.
- **탭 스택 첫 화면은 목록(`unstable_settings.initialRouteName = "index"`)** — 나눔·소모임·봉사 탭과 루트의 기도·삶공부 스택. 링크·알림으로 상세를 바로 열어도 아래에 목록이 깔려 뒤로가기가 목록으로 가고, 탭을 다시 눌러도 상세에 갇히지 않는다. 마이페이지 스택에는 두지 않는다(더보기·기도에서 활동 내역 같은 하위 화면을 바로 열면 뒤로가기가 열었던 화면으로 가야 한다).
- **서버 사진 주소는 `resolveImageUrl`(`src/lib/imageUrl.ts`)로** — 서버는 사진을 `/images/share/…` 처럼 앞부분 없는 경로로 준다(서버 저장·삭제가 이 경로 기준이라 바꾸지 않는다). 사진을 그리는 매퍼는 모두 이 함수로 API 주소를 붙인다. 빠뜨리면 사진이 빈 칸으로 보인다.
- **글쓰기 창은 단계형** — 나눔 등록(사진·제목 → 카테고리·물품 상태 → 수령 장소·설명), 소모임 개설(어떤 모임 → 어떻게 모이나, 일정·장소는 "비워도 돼요"), 기도제목 등록(분류 → 제목·내용 → 이름 표시)은 한 화면에 한 가지씩 묻는다. 뼈대는 `StepFormLayout`(상단 바 오른쪽 "n/전체" + 진행 막대 + 단계 제목 + 주 버튼 "다음" → 마지막만 등록 문구), 상태는 `useStepForm`. "다음" 은 그 단계 입력만 확인하고(서비스 검사와 같은 기준), 보내는 값·API 는 단계 전과 같다. 수정 화면도 같은 단계를 쓴다. 노약자가 긴 폼에서 길을 잃지 않게 하려는 결정이다. 검사에 걸리면 글자 수처럼 입력칸 오류는 그 칸 바로 아래(`error`)에, 사진·카테고리·등록 실패처럼 칸이 없는 오류는 아래 주 버튼 바로 위에 보인다. 폼 맨 아래에 두면 버튼·키보드에 가려 "다음"이 아무 반응 없는 것처럼 보인다.
- **글쓰기 창 닫기 — 첫 단계 ×, 그다음 ‹ 뒤로, 닫히기 전 경고** — 2단계부터 상단 ‹ 와 안드로이드 뒤로·iOS 밀어 닫기는 창을 닫지 않고 이전 단계로 간다. 첫 단계에서 창이 닫히려 할 때(×·뒤로·밀어 닫기) 입력이 있으면 위험 확인 창 "작성 중인 내용이 사라져요"(닫기 / 계속 쓰기)를 먼저 띄우고, 입력이 없으면 바로 닫는다. 막기는 `usePreventRemove`(`expo-router/react-navigation`)로 해 iOS 밀어 닫기도 붙잡는다. 등록·수정이 끝나 떠날 때는 `form.leave()` 로 막기를 풀고 이동한다.
- **작성 입력은 `ModalFormTextInput` 소유** — 화면은 값·제약만 넘긴다. 검색은 `SearchField`.
- **글쓰기 카테고리는 큰 칸** — 목록 필터는 가로 스크롤 칩, 개설·등록 화면(소모임·나눔·기도) 카테고리는 두 줄 큰 칸 `CategoryTiles` 로 모두 보이고 미리 골라 두지 않는다.
- **섹션 제목은 heading(20)** — 탭·상세·마이페이지의 목록 묶음 제목은 모두 같은 크기로 쓴다.
- **인원·진도 막대가 있는 카드에는 › 를 두지 않는다** — 소모임·봉사·삶공부 카드. › 자리 때문에 막대와 남은 자리가 안쪽에서 끊긴다.
- **글자 수 안내는 입력칸 아래 한 곳** — 왼쪽에 규칙("2~20자"), 오른쪽에 지금 글자 수("3/20"). 안내 글(placeholder)이나 제목 옆에는 적지 않는다.
- **새로 나타난 문구는 소리로도 알린다** — 완료 알림·오류 글자는(오류는 `ErrorText`·`InputErrorText`) iOS 는 `useAnnounce`, Android 는 `accessibilityLiveRegion="polite"` 로 읽는다(iOS 에는 뒤의 속성이 없다).
- **체크 모양** — 여러 개 고르기·동의는 둥근 네모(`Checkbox`, 직접 그리면 `CheckboxMark`), 하나만 고르기는 동그라미(`Radio`).
- **빈 화면·오류는 크기 2단** — 화면 전체는 `Empty`·`ErrorState` 기본(전체용: 아이콘 64·제목 20·설명 17·주 버튼 52, 오류는 ↻ 다시 시도 주 버튼). 카드·섹션 안은 `size="section"`(아이콘 없는 회색 상자 한 줄 + 오른쪽 글자 버튼). 오류 제목은 원인을 말한다: 오프라인(`useIsOnline`)이거나 `isNetworkError(error)` 면 "인터넷 연결이 끊겼어요", 그 밖에는 "불러오지 못했어요". 목록 로딩 `ListSkeleton` 은 `ListRow` 와 같은 모양에 빛이 지나가는 shimmer(동작 줄이기면 정지).
- **sticky 헤더 기본 숨김은 direction(아래 12px / 위 4px)** — 화면이 `past-inset` / `never` 로 바꿀 수 있다. 숨긴 route 의 0 크기 layout 은 탭·필터 geometry 로 쓰지 않는다.
- **앱 로고는 흰 바탕 '열린 ㅁ'** — 오른쪽이 열린 ㅁ(ㄷ 획, primary600) + 열린 문짝(primary200) + 점 눈·살짝 비대칭 미소(primary900), 흰 바탕, 그라데이션 없음. 'AI 느낌' 을 빼려고 단색·한글 소재로 정했다. 원본은 `assets/brand/*.svg`, 아이콘 PNG 는 그 SVG 에서 만든다(macOS `sips`).
- **앱 시작은 '문 열림' 로고 애니메이션을 끝까지 보여 준다** — 시스템 스플래시는 닫힌 ㅁ(`splash-icon`, 너비 200)이고, 루트 레이아웃이 같은 자리에서 `AnimatedSplash` 를 덮어 이어 간다: 닫힌 ㅁ → 오른쪽 획이 문짝으로 열림 → 눈 → 미소(이때 로고 아래에 두 색 앱 이름 "열린문커넥트" 가 떠오름, 글꼴이 준비된 뒤에만) → 깜빡(2.1초). 애니메이션이 끝나고 글꼴·로그인 확인까지 끝나면 200ms 에 걸쳐 사라지고 로그인(또는 홈)이 드러난다. 동작 줄이기면 완성 로고를 0.6초 보여 준다. 두 스플래시의 로고 크기·자리를 바꿀 때는 `app.config.ts` imageWidth 와 `AnimatedSplash` 의 `LOGO_SIZE` 를 같이 바꾼다.
- **화면 안 로고는 살아 있는 작은 로고(`AnimatedLogoMark`)** — 로그인 제목 위(뱃지 자리)와 홈 머리줄(앱 이름 글자 대신, 읽어 주기는 앱 이름)에 둔다. 몇 초마다 두 번 깜빡이고 열린 문 쪽을 잠깐 본다. 화면을 누르거나 끌면 눈이 손가락 쪽을 보고, 손을 떼면 가운데로 돌아온다. 터치 위치는 루트 레이아웃 바깥 View 가 지켜보기만 해서(`src/lib/touchGaze.ts`) 버튼·스크롤 동작에는 끼어들지 않는다. 동작 줄이기면 움직이지 않는다.
- **런타임 설정** — Node 는 `package.json` `engines`. iOS 는 `expo-build-properties` 의 `ios.enableSceneSupport` 로 scene lifecycle 을 켠다. `ios/`·`android/` 는 gitignore 이며 prebuild 로 다시 만든다.

## 미결

- #212 Sentry 소스맵·디버그 심볼 업로드 (Sentry org/project 와 `SENTRY_AUTH_TOKEN` 필요)

## 코드 위치

- 네트워크·캐시·오류: `src/lib/` (`apiClient`, `queryClient`, `sentry`, `reportResponseIssue`, `parse`)
- 공통 타입: `src/types/api.ts`, `src/types/common.ts`
- 레이아웃·UI: `src/components/layout/`, `src/components/ui/`
- 디자인 토큰: `design-system/tokens.json`, `src/constants/` (`theme.ts`, `designTokens.json`), `scripts/sync-design-tokens.mjs`
- 스크립트·CI: `scripts/check-api-contract.mjs`, `scripts/api-contract/<도메인>.mjs`, `.github/workflows/ci.yml`
- 문서·규칙: `AGENTS.md`, `.task-flow.conf`, `docs/INDEX.md`

## 의존성 · 관련 ADR

- Expo SDK 57, Dev Client, Reanimated, TanStack Query, Zustand, Lucide(`lucide-react-native`), Sentry
- 작업 추적은 GitHub Issues / PR description. 홈 루트 화면 지도는 [home.md](home.md)
- [ADR 0001 — 기술 스택](../adr/0001-tech-stack.md)
- [ADR 0003 — MVP 범위는 Notion 최신 정의 우선](../adr/0003-mvp-scope-notion-first.md)
- [ADR 0004 — Notion v1 범위와 Expo Dev Client 기준](../adr/0004-notion-v1-dev-client-scope.md)
- [ADR 0005 — 모바일 E2E는 Maestro 우선](../adr/0005-mobile-e2e-maestro-first.md)
- [ADR 0006 — Gluestack/NativeWind 퇴역 및 공통 UI 모듈화](../adr/0006-retire-nativewind-gluestack.md)
- [ADR 0007 — 디자인 시스템 v2 반영](../adr/0007-design-system-v2.md)
