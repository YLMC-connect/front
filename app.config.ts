import type { ConfigContext, ExpoConfig } from "expo/config";

const bundleIds = {
  development: "com.ylmc.connect.dev",
  preview: "com.ylmc.connect.preview",
  production: "com.ylmc.connect",
} as const;

type Variant = keyof typeof bundleIds;

// App Store 에 먼저 등록한 앱 ID 가 달라 iOS production 만 따로 둔다. Play 스토어는 com.ylmc.connect.
const iosBundleIds: Record<Variant, string> = {
  ...bundleIds,
  production: "com.pickle.ylmcconnect",
};

// 빌드 번호는 빌드한 한국 시각으로 정한다. iOS 는 YYMMDDHHmm(예: 2612060129),
// Android 는 YYMMDDHH(예: 26120601). Play 스토어 versionCode 상한(2,100,000,000)
// 때문에 Android 는 분을 뺀다. BUILD_TIME=YYMMDDHHmm 으로 시각을 고정할 수 있다.
function buildTime(): string {
  const fixed = process.env.BUILD_TIME?.trim();
  if (fixed) {
    if (!/^\d{10}$/.test(fixed)) {
      throw new Error("BUILD_TIME 은 YYMMDDHHmm 10자리 숫자여야 합니다.");
    }
    return fixed;
  }
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const two = (n: number) => String(n).padStart(2, "0");
  return (
    two(kst.getUTCFullYear() % 100) +
    two(kst.getUTCMonth() + 1) +
    two(kst.getUTCDate()) +
    two(kst.getUTCHours()) +
    two(kst.getUTCMinutes())
  );
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const variant =
    (process.env.APP_VARIANT as Variant | undefined) ?? "development";
  const resolvedVariant = variant in bundleIds ? variant : "development";
  const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim() || undefined;
  // EAS 프로젝트 ID. `eas init` 으로 받은 값을 EAS 환경 변수(또는 .env)에 넣는다.
  // 있어야 앱 내부 업데이트(expo-updates)가 켜진다. 없으면 빌드에 들어간 화면만 쓴다.
  const easProjectId = process.env.EAS_PROJECT_ID?.trim() || undefined;
  const builtAt = buildTime();

  if (!apiUrl && process.env.NODE_ENV !== "test") {
    throw new Error(
      "EXPO_PUBLIC_API_URL이 필요합니다. `.env.example`을 복사해 `.env`를 만들고 팀에서 받은 API origin을 넣으세요.",
    );
  }

  return {
    ...config,
    // 홈 화면에 보이는 앱 이름. 개발·미리보기 빌드는 뒤에 표시를 붙여 배포 앱과 구분한다.
    name: {
      production: "열린문커넥트",
      preview: "열린문커넥트 (preview)",
      development: "열린문커넥트 (dev)",
    }[resolvedVariant],
    slug: "ylmc-connect",
    scheme: "ylmc-connect",
    // 사용자에게 보이는 버전. 빌드 번호는 빌드 시각으로 정한다(위 buildTime, eas.json appVersionSource: local).
    version: "0.1.0",
    // 앱 내부 업데이트는 같은 버전 빌드에만 내려간다. 네이티브 모듈을 바꾸면 version 을 올린다.
    runtimeVersion: { policy: "appVersion" },
    updates: easProjectId
      ? { url: `https://u.expo.dev/${easProjectId}`, enabled: true }
      : { enabled: false },
    orientation: "portrait",
    userInterfaceStyle: "light",
    // 앱 아이콘 원본은 assets/brand/*.svg. PNG 는 그 SVG 에서 만든다.
    icon: "./assets/brand/icon.png",
    ios: {
      supportsTablet: false,
      bundleIdentifier: iosBundleIds[resolvedVariant],
      buildNumber: builtAt,
      // 표준 암호화(HTTPS)만 쓴다. 업로드마다 수출 규정 질문을 받지 않게 한다.
      config: { usesNonExemptEncryption: false },
    },
    android: {
      package: bundleIds[resolvedVariant],
      versionCode: Number(builtAt.slice(0, 8)),
      adaptiveIcon: {
        foregroundImage: "./assets/brand/adaptive-icon.png",
        monochromeImage: "./assets/brand/adaptive-icon-monochrome.png",
        backgroundColor: "#ffffff",
      },
      // 쓰지 않는 권한을 막는다. 진동은 쓰지 않고, 다른 앱 위에 그리기는 개발 빌드의 개발 메뉴만 쓴다.
      // expo-calendar 플러그인이 넣는 캘린더 권한을 막는다. 일정 추가는 시스템 화면(Intent)만 써서 권한이 필요 없다.
      blockedPermissions: [
        "android.permission.READ_CALENDAR",
        "android.permission.WRITE_CALENDAR",
        "android.permission.VIBRATE",
        ...(resolvedVariant === "development"
          ? []
          : ["android.permission.SYSTEM_ALERT_WINDOW"]),
      ],
    },
    web: {
      bundler: "metro",
      favicon: "./assets/brand/favicon.png",
    },
    experiments: {
      ...(process.env.EXPO_BASE_URL
        ? { baseUrl: process.env.EXPO_BASE_URL }
        : {}),
    },
    plugins: [
      "expo-router",
      // 토큰 저장에 Face ID 를 쓰지 않는다. 쓰지 않는 권한 문구가 들어가지 않게 끈다.
      ["expo-secure-store", { faceIDPermission: false }],
      [
        "expo-image-picker",
        {
          // 앨범에서 사진을 고르기만 한다. 카메라·마이크는 쓰지 않아 권한을 넣지 않는다.
          photosPermission:
            "나눔 글과 소모임 사진을 올리려고 앨범의 사진을 사용해요.",
          cameraPermission: false,
          microphonePermission: false,
        },
      ],
      [
        "expo-font",
        {
          // 글꼴을 빌드할 때 앱에 넣는다. 파일 이름이 곧 글꼴 이름이다(src/constants/fonts.ts).
          // 글꼴을 바꾸면 앱을 새로 빌드해야 보인다.
          fonts: [
            "./assets/fonts/Pretendard-Regular.otf",
            "./assets/fonts/Pretendard-Medium.otf",
            "./assets/fonts/Pretendard-SemiBold.otf",
            "./assets/fonts/Pretendard-Bold.otf",
          ],
        },
      ],
      "expo-image",
      "expo-status-bar",
      [
        "expo-splash-screen",
        {
          // 앱을 켤 때 잠깐 뜨는 시스템 시작 화면. 흰 바탕 + 로고(앱 아이콘과 같은 모양).
          image: "./assets/brand/splash-icon.png",
          imageWidth: 200,
          resizeMode: "contain",
          backgroundColor: "#ffffff",
        },
      ],
      ["expo-dev-client", { toolsButton: false }],
      [
        "expo-calendar",
        {
          // 일정 상세 "내 캘린더에 추가"는 휴대폰 기본 새 일정 화면만 띄운다(쓰기 전용).
          writeOnlyAccess: true,
          writeOnlyCalendarPermission:
            "교회 일정을 내 캘린더에 추가하려고 사용해요.",
          calendarPermission: "교회 일정을 내 캘린더에 추가하려고 사용해요.",
          // 미리 알림은 쓰지 않아 권한 문구를 넣지 않는다(false 면 Info.plist 에서 지운다).
          remindersPermission: false,
        },
      ],
      [
        "@sentry/react-native/expo",
        {
          // 배포 빌드에서 소스맵·디버그 심볼을 이 Sentry 프로젝트로 올린다.
          // 업로드 토큰(SENTRY_AUTH_TOKEN)은 EAS secret 으로만 넣는다.
          url: "https://sentry.io/",
          organization: "ylmc",
          project: "ylmc-connect",
        },
      ],
      [
        "expo-build-properties",
        {
          ios: {
            enableSceneSupport: true,
          },
        },
      ],
    ],
    ...(process.env.EXPO_OWNER ? { owner: process.env.EXPO_OWNER } : {}),
    extra: {
      apiUrl,
      variant: resolvedVariant,
      ...(easProjectId ? { eas: { projectId: easProjectId } } : {}),
    },
  };
};
