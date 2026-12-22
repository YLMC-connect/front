#!/usr/bin/env bash
# 스토어에 올릴 배포 빌드(iOS .ipa, Android .aab)를 이 Mac 에서 만든다. EAS 로그인 없이 쓴다.
# 사용법: scripts/release-build.sh [all|ios|android]   (기본 all)
# 자세한 설명은 docs/RELEASE.md.
set -euo pipefail

PLATFORM="${1:-all}"
case "$PLATFORM" in all|ios|android) ;; *) echo "사용법: $0 [all|ios|android]" >&2; exit 2 ;; esac

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# prebuild --clean 이 ios/·android/ 를 새로 만든다. 메인 체크아웃의 개발 빌드(ios/)를 지우지 않게 작업 폴더(worktree)에서만 돈다.
if [ "$(git rev-parse --git-dir)" = "$(git rev-parse --git-common-dir)" ] && [ "${ALLOW_MAIN_CHECKOUT:-}" != "1" ]; then
  echo "메인 체크아웃에서는 돌리지 않습니다. 'git worktree add ../front-release origin/main' 으로 작업 폴더를 만들어 그 안에서 실행하세요." >&2
  exit 1
fi

APPLE_TEAM_ID="${APPLE_TEAM_ID:-LY6QB744Z4}"
ANDROID_SIGNING_PROPERTIES="${ANDROID_SIGNING_PROPERTIES:-$ROOT/../keys/ylmc-connect-android.properties}"
# 작업 폴더에서 실행하면 ROOT 가 front-xxx 이므로 keys 는 ylmctf/keys 로 찾는다.
[ -f "$ANDROID_SIGNING_PROPERTIES" ] || ANDROID_SIGNING_PROPERTIES="$(cd "$ROOT/.." && pwd)/keys/ylmc-connect-android.properties"

[ -f .env ] || { echo ".env 가 없습니다. 메인 체크아웃의 .env 를 복사하세요(cp ../front/.env .)." >&2; exit 1; }
[ -d node_modules ] || { echo "node_modules 가 없습니다. npm ci 를 먼저 하세요." >&2; exit 1; }
if [ "$PLATFORM" != "ios" ] && [ ! -f "$ANDROID_SIGNING_PROPERTIES" ]; then
  echo "Android 서명 설정이 없습니다: $ANDROID_SIGNING_PROPERTIES" >&2; exit 1
fi

# Xcode·Gradle 빌드 단계(expo-updates 등)가 app.config.ts 를 다시 읽는데 .env 를 스스로 불러오지 않는다.
set -a
# shellcheck disable=SC1091
. ./.env
set +a
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
# CocoaPods 는 UTF-8 로캘이 아니면 멈춘다.
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
export APP_VARIANT=production
# SENTRY_AUTH_TOKEN 이 이 Mac 에 없어 기호 파일 업로드를 끈다(#212).
export SENTRY_DISABLE_AUTO_UPLOAD=true
# 빌드 번호(app.config.ts buildTime). 두 플랫폼이 같은 시각을 쓰게 한 번만 정한다.
export BUILD_TIME="${BUILD_TIME:-$(TZ=Asia/Seoul date +%y%m%d%H%M)}"

OUT="${OUT:-$(cd "$ROOT/.." && pwd)/builds/$BUILD_TIME}"
mkdir -p "$OUT"
echo "빌드 시각 $BUILD_TIME → iOS 빌드 번호 $BUILD_TIME, Android versionCode ${BUILD_TIME:0:8}"
echo "결과 폴더 $OUT"

npx expo prebuild --clean --platform "$PLATFORM"

if [ "$PLATFORM" != "ios" ]; then
  # prebuild 가 만든 build.gradle 은 release 도 debug 키로 서명한다. 업로드 키로 바꾼다.
  SIGNING_PROPERTIES="$ANDROID_SIGNING_PROPERTIES" node - <<'NODE'
const fs = require("fs");
const p = "android/app/build.gradle";
let s = fs.readFileSync(p, "utf8");
const release = `
        release {
            def props = new Properties()
            file('${process.env.SIGNING_PROPERTIES}').withInputStream { props.load(it) }
            storeFile file(props['storeFile'])
            storePassword props['storePassword']
            keyAlias props['keyAlias']
            keyPassword props['keyPassword']
        }`;
s = s.replace(/(signingConfigs \{[\s\S]*?keyPassword 'android'\n        \})/, `$1${release}`);
const i = s.indexOf("        release {\n            // Caution!");
if (i < 0 || !s.includes("props['storeFile']")) throw new Error("build.gradle 서명 설정을 바꾸지 못했습니다. prebuild 템플릿이 바뀌었는지 보세요.");
const j = s.indexOf("signingConfig signingConfigs.debug", i);
s = s.slice(0, j) + "signingConfig signingConfigs.release" + s.slice(j + "signingConfig signingConfigs.debug".length);
fs.writeFileSync(p, s);
NODE
fi

if [ "$PLATFORM" != "android" ]; then
  echo "== iOS 아카이브 (로그 $OUT/ios-archive.log)"
  ( cd ios && xcodebuild -workspace app.xcworkspace -scheme app -configuration Release \
      -destination 'generic/platform=iOS' -archivePath "$OUT/app.xcarchive" \
      DEVELOPMENT_TEAM="$APPLE_TEAM_ID" CODE_SIGN_STYLE=Automatic -allowProvisioningUpdates archive ) \
    > "$OUT/ios-archive.log" 2>&1 || { tail -40 "$OUT/ios-archive.log"; exit 1; }
  cat > "$OUT/ExportOptions.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>export</string>
  <key>teamID</key><string>$APPLE_TEAM_ID</string>
  <key>signingStyle</key><string>automatic</string>
</dict></plist>
PLIST
  echo "== iOS ipa 내보내기 (로그 $OUT/ios-export.log)"
  xcodebuild -exportArchive -archivePath "$OUT/app.xcarchive" -exportPath "$OUT" \
    -exportOptionsPlist "$OUT/ExportOptions.plist" -allowProvisioningUpdates \
    > "$OUT/ios-export.log" 2>&1 || { tail -30 "$OUT/ios-export.log"; exit 1; }
fi

if [ "$PLATFORM" != "ios" ]; then
  echo "== Android aab (로그 $OUT/android.log)"
  ( cd android && ./gradlew bundleRelease --console=plain ) > "$OUT/android.log" 2>&1 \
    || { tail -40 "$OUT/android.log"; exit 1; }
  cp android/app/build/outputs/bundle/release/app-release.aab "$OUT/ylmc-connect-${BUILD_TIME:0:8}.aab"
fi

echo "완료: $OUT"
ls -1 "$OUT" | grep -E '\.(ipa|aab)$' || true
