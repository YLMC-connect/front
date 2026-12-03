import type { ConfigContext, ExpoConfig } from "expo/config";

const bundleIds = {
  development: "com.ylmc.connect.dev",
  preview: "com.ylmc.connect.preview",
  production: "com.ylmc.connect",
} as const;

type Variant = keyof typeof bundleIds;

export default ({ config }: ConfigContext): ExpoConfig => {
  const variant =
    (process.env.APP_VARIANT as Variant | undefined) ?? "development";
  const resolvedVariant = variant in bundleIds ? variant : "development";
  const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim() || undefined;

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
    version: "0.1.0",
    orientation: "portrait",
    userInterfaceStyle: "light",
    // 앱 아이콘 원본은 assets/brand/*.svg. PNG 는 그 SVG 에서 만든다.
    icon: "./assets/brand/icon.png",
    ios: {
      supportsTablet: false,
      bundleIdentifier: bundleIds[resolvedVariant],
    },
    android: {
      package: bundleIds[resolvedVariant],
      adaptiveIcon: {
        foregroundImage: "./assets/brand/adaptive-icon.png",
        monochromeImage: "./assets/brand/adaptive-icon-monochrome.png",
        backgroundColor: "#ffffff",
      },
      // expo-calendar 플러그인이 넣는 캘린더 권한을 막는다. 일정 추가는 시스템 화면(Intent)만 써서 권한이 필요 없다.
      blockedPermissions: [
        "android.permission.READ_CALENDAR",
        "android.permission.WRITE_CALENDAR",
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
      "expo-secure-store",
      "expo-font",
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
    extra: {
      apiUrl,
      variant: resolvedVariant,
    },
  };
};
