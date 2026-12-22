# 배포 빌드 — 스토어에 올릴 파일 만들기

새 세션도 사용자에게 묻지 않고 이 문서만 보고 빌드할 수 있게 정리했다. EAS 에는 로그인하지 않는다. 이 Mac 에서 직접 빌드한다.

## 한 줄 요약

```bash
git worktree add ../front-release origin/main   # 메인 체크아웃이 아닌 작업 폴더에서
cd ../front-release && cp ../front/.env . && npm ci
scripts/release-build.sh            # all | ios | android
```

결과 파일은 `ylmctf/builds/<빌드 시각>/` 에 생긴다(저장소 밖이라 작업 폴더를 지워도 남는다).

- iOS: `ylmctf/builds/<시각>/*.ipa` — App Store Connect 에 올린다(Transporter 앱, 또는 Xcode Organizer 에서 `app.xcarchive`).
- Android: `ylmctf/builds/<시각>/ylmc-connect-<versionCode>.aab` — Play Console 비공개 테스트 트랙에 올린다.

스토어 업로드는 사용자가 한다. 에이전트는 파일까지만 만든다.

## 스토어 정보

|             | iOS (App Store)                                     | Android (Play 스토어)                           |
| ----------- | --------------------------------------------------- | ----------------------------------------------- |
| 앱 ID       | `com.pickle.ylmcconnect`                            | `com.ylmc.connect`                              |
| 빌드 번호   | `YYMMDDHHmm` (예: 2612060129)                       | `YYMMDDHH` (예: 26120601)                       |
| 보이는 버전 | `app.config.ts` 의 `version`                        | 같음                                            |
| 서명        | Apple Distribution 인증서, 팀 `LY6QB744Z4` (키체인) | 업로드 키 `ylmctf/keys/ylmc-connect-upload.jks` |

- 앱 ID 는 스토어에 먼저 등록한 값이라 바꿀 수 없다. iOS production 만 `app.config.ts` 의 `iosBundleIds` 로 따로 둔다.
- 빌드 번호는 빌드한 한국 시각으로 `app.config.ts` 가 정한다. 스토어는 이전보다 큰 번호만 받는다. Play 스토어는 versionCode 상한(2,100,000,000) 때문에 분을 뺀다. 같은 시(時)에 Android 를 두 번 올려야 하면 `BUILD_TIME=YYMMDDHHmm` 으로 다음 시각을 정해 빌드한다.
- 보이는 버전은 그대로 둬도 된다. 다만 네이티브 모듈·권한·앱 설정을 바꿨으면 `version` 을 올린다(앱 내부 업데이트가 같은 버전 빌드에만 내려가기 때문, ADR 0008).
- Android 서명 설정 파일 `ylmctf/keys/ylmc-connect-android.properties` 에 `storeFile`·`storePassword`·`keyAlias`·`keyPassword` 가 있다. 비밀번호를 화면에 출력하지 않는다.

## 스크립트가 하는 일

[`scripts/release-build.sh`](../scripts/release-build.sh)

1. `APP_VARIANT=production` 으로 `expo prebuild --clean` — `ios/`·`android/` 를 새로 만든다. 그래서 메인 체크아웃에서는 돌지 않는다(개발 빌드 `ios/` 가 지워진다).
2. `android/app/build.gradle` 의 release 서명을 debug 키에서 업로드 키로 바꾼다. prebuild 할 때마다 되돌아가므로 매번 한다.
3. iOS: `xcodebuild archive` → `-exportArchive`(app-store-connect, 내보내기만).
4. Android: `./gradlew bundleRelease`.

로그는 결과 폴더의 `ios-archive.log`·`ios-export.log`·`android.log`. 15~25분 걸리므로 백그라운드로 돌린다.

## 막히는 곳

- **CocoaPods `Unicode Normalization not appropriate for ASCII-8BIT`** — 로캘이 UTF-8 이 아니다. 스크립트가 `LANG=en_US.UTF-8` 을 넣는다.
- **`EXPO_PUBLIC_API_URL이 필요합니다`** — 작업 폴더에 `.env` 가 없다. 메인 체크아웃의 `.env` 를 복사한다. Xcode 의 expo-updates 단계도 `app.config.ts` 를 다시 읽는데 `.env` 를 스스로 불러오지 않아, 스크립트가 `.env` 를 환경 변수로 내보낸다.
- **`SDK location not found`** — `ANDROID_HOME` 이 비었다. 스크립트가 `~/Library/Android/sdk` 를 쓴다.
- **Sentry 기호 파일** — 이 Mac 에 `SENTRY_AUTH_TOKEN` 이 없어 업로드를 끈다(`SENTRY_DISABLE_AUTO_UPLOAD=true`). 그래서 배포 빌드 오류가 Sentry 에서 코드 줄로 풀리지 않는다(#212).
- **EAS** — `eas.json` 은 나중에 EAS 빌드로 옮길 때를 위해 두었다. 지금은 쓰지 않으며 `appVersionSource: local` 이라 빌드 번호도 `app.config.ts` 를 따른다.
