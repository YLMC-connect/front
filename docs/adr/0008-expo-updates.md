# ADR 0008 — 앱 내부 업데이트는 expo-updates

- **상태**: 수락
- **일자**: 2026-12-05
- **결정자**: 프로젝트 관리자
- **관련**: [PLAN.md](../../PLAN.md) "네트워크 레이어", [docs/features/common.md](../features/common.md)

---

## 1. 맥락

출시 뒤 화면 오류를 고쳐도 앱스토어 심사(보통 하루 이상)를 거쳐야 성도에게 닿는다. 사용자 대부분이 어르신이라 화면이 깨진 채 하루 넘게 두기 어렵다. 앱은 Expo(EAS 빌드)를 쓰므로 `expo-updates` 로 자바스크립트·그림만 심사 없이 바꿀 수 있다.

## 2. 결정

1. `expo-updates` 를 넣는다. 업데이트 주소는 `https://u.expo.dev/<EAS 프로젝트 ID>` 이고, `EAS_PROJECT_ID` 환경 변수가 있을 때만 켠다. 없으면 빌드에 들어간 화면만 쓴다.
2. runtimeVersion 정책은 `appVersion`. 같은 `version` 빌드에만 업데이트가 내려간다. 네이티브 모듈·권한·앱 설정을 바꾸면 `version` 을 올리고 새 빌드를 낸다.
3. channel 은 빌드 변형 이름과 같다(development·preview·production). 미리보기 channel 에서 먼저 확인한 뒤 production 에 내보낸다.
4. 빌드 번호는 빌드한 한국 시각으로 `app.config.ts` 가 정한다(`appVersionSource: local`). iOS 는 `YYMMDDHHmm`, Android 는 `YYMMDDHH` 다. Play 스토어 versionCode 상한(2,100,000,000) 때문에 Android 는 분을 뺀다. 출시 전부터 이 형식으로 올려 온 번호를 이어 가기 위해서다. Android 는 한 시간에 두 번 올리면 번호가 겹치므로 `BUILD_TIME` 으로 시각을 정해 빌드한다.

## 3. 결과

- 화면 수정은 `eas update --channel production` 으로 심사 없이 내보낼 수 있다. 앱은 켤 때 새 업데이트를 받고, 다음 실행부터 적용한다.
- 네이티브 변경을 업데이트로 내보내면 안 된다. 버전을 올리지 않고 네이티브를 바꾸면 옛 빌드가 새 자바스크립트를 받아 꺼질 수 있다.
- EAS 프로젝트 연결(`eas init`)과 `EAS_PROJECT_ID` 등록이 끝나야 실제로 켜진다.
