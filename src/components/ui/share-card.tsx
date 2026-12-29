import { Image } from "expo-image";
// app-icon 목록에 아직 없는 아이콘이라 lucide 에서 바로 쓴다(선 굵기는 AppIcon 기본 1.5).
import { Gift, MessageCircle } from "lucide-react-native";
import { Children, Fragment, isValidElement, type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { theme } from "../../constants/theme";
import { AppText } from "./app-text";
import { MotionPressable } from "./motion";

/** 나눔 상태. 나눔중(open)은 표시 없음, 예약중은 사진 아래 파란 띠, 나눔완료는 사진 전체 어두운 덮개. */
export type ShareCardState = "open" | "reserved" | "done";

const PHOTO_RADIUS = 10;
/** 흰 배경 사진도 보이게 하는 안쪽 1px 선. 디자인 시스템에 토큰이 없는 반투명 값. */
const PHOTO_INNER_LINE = "rgba(25,31,40,0.06)";
const STATE_LABEL: Record<Exclude<ShareCardState, "open">, string> = {
  reserved: "예약중",
  done: "나눔완료",
};
const thumbColors = [
  theme.colors.thumb1,
  theme.colors.thumb2,
  theme.colors.thumb3,
  theme.colors.thumb4,
  theme.colors.thumb5,
  theme.colors.thumb6,
];

/** ShareCard 를 쌓는 흰 판. 행 사이에만 1px surfaceSubtle 선을 넣는다. */
export function ShareList({
  children,
  style,
  testID,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const rows = Children.toArray(children).filter(isValidElement);

  return (
    <View style={[styles.list, style]} testID={testID}>
      {rows.map((row, index) => (
        <Fragment key={row.key ?? index}>
          {index > 0 ? (
            <View
              style={styles.divider}
              testID={testID ? `${testID}-divider` : undefined}
            />
          ) : null}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

export function ShareCard({
  title,
  state = "open",
  category,
  meta,
  comments,
  photo,
  photoCount,
  thumbSeed = 0,
  onPress,
  style,
  testID,
}: {
  title: string;
  state?: ShareCardState;
  /** 맨 위 카테고리 이름(예: 가구). */
  category?: string;
  /** "[작성자] · [등록 시각]" 한 줄. */
  meta?: string;
  /** 오른쪽 댓글 수. 주지 않으면 숨긴다. */
  comments?: number;
  /** 대표 사진 주소. 없으면 thumb 색 + 선물 아이콘. */
  photo?: string | null;
  /** 사진 수. 2장 이상이면 1/N 을 보인다. */
  photoCount?: number;
  /** 사진이 없을 때 thumb1~6 중 고르는 값. */
  thumbSeed?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const done = state === "done";
  const thumbColor = thumbColors[Math.abs(thumbSeed) % thumbColors.length];

  return (
    <MotionPressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.row, style]}
      testID={testID}
    >
      <View
        style={[styles.photo, { backgroundColor: thumbColor }]}
        testID={testID ? `${testID}-photo` : undefined}
      >
        {photo ? (
          <Image
            contentFit="cover"
            source={{ uri: photo }}
            style={StyleSheet.absoluteFill}
            transition={150}
          />
        ) : (
          <Gift
            size={24}
            color={theme.colors.textMuted}
            strokeWidth={1.5}
            testID={testID ? `${testID}-placeholder` : undefined}
          />
        )}
        <View pointerEvents="none" style={styles.photoLine} />
        {/* 글자를 읽기 전에 모양으로 갈리게, 예약중은 띠·나눔완료는 덮개로 다르게 덮는다. */}
        {state !== "open" ? (
          <View
            style={done ? styles.doneCover : styles.reservedStrip}
            testID={testID ? `${testID}-${state}` : undefined}
          >
            <AppText
              numberOfLines={1}
              variant="caption"
              weight="bold"
              tone="inverse"
            >
              {STATE_LABEL[state]}
            </AppText>
          </View>
        ) : null}
        {photoCount && photoCount >= 2 ? (
          <View
            style={[
              styles.countPill,
              // 예약중 띠와 겹치지 않게 위로 올린다.
              state === "open" ? null : styles.countPillTop,
            ]}
          >
            <AppText
              variant="caption"
              weight="semibold"
              tone="inverse"
              style={styles.smallText}
            >
              1/{photoCount}
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        {category ? (
          <AppText
            variant="caption"
            weight="semibold"
            tone={done ? "muted" : "brand"}
          >
            {category}
          </AppText>
        ) : null}
        <AppText
          numberOfLines={2}
          variant="body"
          weight="semibold"
          tone={done ? "muted" : "primary"}
        >
          {title}
        </AppText>
        {meta || comments != null ? (
          <View style={styles.metaRow}>
            <AppText
              numberOfLines={1}
              variant="caption"
              weight="regular"
              tone="muted"
              style={styles.metaText}
            >
              {meta}
            </AppText>
            {comments != null ? (
              <View
                accessibilityLabel={`댓글 ${comments}개`}
                style={styles.comments}
                testID={testID ? `${testID}-comments` : undefined}
              >
                <MessageCircle
                  size={14}
                  color={theme.colors.textMuted}
                  strokeWidth={1.5}
                />
                <AppText variant="caption" weight="regular" tone="muted">
                  {comments}
                </AppText>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </MotionPressable>
  );
}

/** 묶음 카드 한 줄의 위아래 안쪽 여백. 같은 카드 안에 다른 줄(활동 내역 댓글 등)을 그릴 때 함께 쓴다. */
export const SHARE_ROW_PADDING_Y = 14;

const styles = StyleSheet.create({
  list: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    overflow: "hidden",
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.surfaceSubtle,
  },
  row: {
    flexDirection: "row",
    gap: 14,
    paddingVertical: SHARE_ROW_PADDING_Y,
    paddingHorizontal: theme.spacing[4],
    backgroundColor: theme.colors.surface,
  },
  photo: {
    width: theme.layout.listThumb,
    height: theme.layout.listThumb,
    borderRadius: PHOTO_RADIUS,
    overflow: "hidden",
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  photoLine: {
    ...StyleSheet.absoluteFill,
    borderRadius: PHOTO_RADIUS,
    borderWidth: 1,
    borderColor: PHOTO_INNER_LINE,
  },
  // 예약중: 사진은 그대로 보이고 아래에 파란 띠.
  reservedStrip: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    backgroundColor: theme.colors.primary,
    paddingVertical: 3,
  },
  // 나눔완료: 사진 전체를 어둡게 덮고 가운데에 글자.
  doneCover: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.photoBadge,
  },
  countPill: {
    position: "absolute",
    right: 5,
    bottom: 5,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.photoBadge,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  countPillTop: {
    top: 5,
    bottom: "auto",
  },
  // 사진 위 작은 라벨은 ShareCard 규격대로 11/16.
  smallText: {
    fontSize: 11,
    lineHeight: 16,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  metaRow: {
    marginTop: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    minWidth: 0,
  },
  metaText: {
    flexShrink: 1,
    minWidth: 0,
  },
  comments: {
    marginLeft: "auto",
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[1],
  },
});
