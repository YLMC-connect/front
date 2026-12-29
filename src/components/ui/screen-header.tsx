import type { ReactNode, RefObject } from "react";
import { StyleSheet, View } from "react-native";
import { theme } from "../../constants/theme";
import { useScaleHeightForFont } from "../../lib/fontScale";
import { AnimatedLogoMark } from "../brand/AnimatedLogoMark";
import { AppText } from "./app-text";
import { AppIcon } from "./app-icon";
import { GlassBackdrop } from "./glass-backdrop";
import { MotionPressable } from "./motion";

/** 머리글 로고 높이. 홈 머리줄과 같다. */
export const HEADER_LOGO_HEIGHT = 30;
/** 머리글 제목 줄(로고·제목) 높이. */
const SCREEN_HEADER_TITLE_ROW_HEIGHT = 32;
/**
 * 탭 머리글 위 여백. 제목 줄(32)을 안쪽 화면 상단바(44) 가운데와 같은 높이에 둔다: (44 - 32) / 2 = 6.
 * 그래서 탭을 오가거나 상세로 들어가도 머리글 글자가 시작하는 높이가 같다.
 */
export const SCREEN_HEADER_TOP_PADDING =
  (theme.size.topbarHeight - SCREEN_HEADER_TITLE_ROW_HEIGHT) / 2;
/** 넓은 머리글(소제목 있음) 아래 여백. 상태 표시줄이 없는 바텀 모달 위 여백에도 쓴다. */
export const SCREEN_HEADER_VERTICAL_PADDING = 20;
/** 좁은 머리글(홈, 소제목·고정 컨트롤 없음) 아래 여백. 높이를 제목 바로 아래까지로 줄인다. */
export const SCREEN_HEADER_COMPACT_BOTTOM_PADDING = 8;
/** 넓은 머리글 높이: 위 6 + 제목·소제목 49 + 아래 20 = 75. */
export const SCREEN_HEADER_HEIGHT = SCREEN_HEADER_TOP_PADDING + 49 + 20;
/** 좁은 머리글 높이: 위 6 + 제목 32 + 아래 8 = 46. */
export const SCREEN_HEADER_COMPACT_HEIGHT =
  SCREEN_HEADER_TOP_PADDING +
  SCREEN_HEADER_TITLE_ROW_HEIGHT +
  SCREEN_HEADER_COMPACT_BOTTOM_PADDING;
/** 머리글 높이. 글자 크기 설정이 크면 함께 커진다(StickyHeaderScreen 계산도 이 값을 쓴다). */
export function useScreenHeaderHeight(compact = false) {
  const scale = useScaleHeightForFont();
  return scale(compact ? SCREEN_HEADER_COMPACT_HEIGHT : SCREEN_HEADER_HEIGHT);
}

export function ScreenHeader({
  title,
  titleContent,
  subtitle,
  right,
  onBack,
  blurTarget,
  topInset = 0,
  compact = false,
  backdrop = true,
  testID = "screen-header",
}: {
  title: string;
  /** 제목 글자 대신 보여 줄 것(홈의 로고). 읽어 주기는 title 로 한다. */
  titleContent?: ReactNode;
  subtitle?: string;
  right?: ReactNode;
  /** 주면 로고 자리에 뒤로 버튼을 둔다(더보기에서 여는 기도·삶공부처럼 탭이 아닌 화면). */
  onBack?: () => void;
  blurTarget?: RefObject<View | null>;
  topInset?: number;
  compact?: boolean;
  /**
   * 유리 바탕을 머리글이 직접 그린다. 아래에 고정 컨트롤이 붙는 화면은 둘을 한 장으로 덮어야
   * 이음매가 보이지 않아, 그 화면(StickyHeaderScreen)이 끄고 대신 그린다.
   */
  backdrop?: boolean;
  testID?: string;
}) {
  const headerHeight = useScreenHeaderHeight(compact);
  const bottomPadding = compact
    ? SCREEN_HEADER_COMPACT_BOTTOM_PADDING
    : SCREEN_HEADER_VERTICAL_PADDING;
  const actionTop = (headerHeight - theme.layout.touchTarget) / 2;

  return (
    <View
      testID={testID}
      style={[
        styles.header,
        // 제목을 위(여백 6)에서부터 둬서 넓은·좁은 머리글과 안쪽 상단바의 제목 자리가 같다.
        styles.headerTopAligned,
        {
          height: headerHeight + topInset,
          paddingTop: SCREEN_HEADER_TOP_PADDING + topInset,
          paddingBottom: bottomPadding,
        },
      ]}
    >
      {backdrop ? (
        <GlassBackdrop blurTarget={blurTarget} testID={testID} />
      ) : null}
      <View style={[styles.text, right ? styles.textWithAction : null]}>
        {titleContent ? (
          <View
            accessible
            accessibilityRole="header"
            accessibilityLabel={title}
            style={styles.titleContent}
          >
            {titleContent}
          </View>
        ) : (
          // 탭 머리글은 홈처럼 왼쪽에 로고를 두고 제목을 잇는다.
          <View style={[styles.titleContent, onBack ? styles.withBack : null]}>
            {onBack ? (
              <MotionPressable
                accessibilityLabel="뒤로"
                accessibilityRole="button"
                hitSlop={8}
                onPress={onBack}
                style={styles.back}
                testID={`${testID}-back`}
              >
                <AppIcon
                  name="chevron-left"
                  size={28}
                  color={theme.colors.text}
                />
              </MotionPressable>
            ) : (
              <AnimatedLogoMark height={HEADER_LOGO_HEIGHT} />
            )}
            <AppText
              accessibilityRole="header"
              variant="title"
              numberOfLines={1}
            >
              {title}
            </AppText>
          </View>
        )}
        {subtitle ? (
          <AppText variant="caption" tone="muted" style={styles.subtitle}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right ? (
        <View style={[styles.action, { top: actionTop + topInset }]}>
          {right}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: theme.layout.screenX,
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    overflow: "hidden",
    justifyContent: "center",
  },
  headerTopAligned: {
    justifyContent: "flex-start",
  },
  text: {
    minWidth: 0,
  },
  textWithAction: {
    // 오른쪽 버튼(글자 포함)이 들어갈 자리.
    paddingRight: 120,
  },
  titleContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
  },
  withBack: {
    gap: theme.spacing[1],
  },
  // 아이콘 안쪽 여백만큼 왼쪽으로 당겨, 화살표가 본문 시작 줄에 맞게 보인다.
  back: {
    width: 32,
    height: SCREEN_HEADER_TITLE_ROW_HEIGHT,
    marginLeft: -theme.spacing[2],
    alignItems: "center",
    justifyContent: "center",
  },
  subtitle: {
    marginTop: 2,
  },
  action: {
    position: "absolute",
    right: theme.layout.screenX,
    minWidth: theme.layout.touchTarget,
    minHeight: theme.layout.touchTarget,
    alignItems: "center",
    justifyContent: "center",
  },
});
