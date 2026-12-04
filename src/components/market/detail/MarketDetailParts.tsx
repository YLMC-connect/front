import { AppIcon } from "@/components/ui/app-icon";
import { Pressable, View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";
import { AppText, Avatar } from "../../ui";
import { theme } from "../../../constants/theme";
import type { MarketDetailComment } from "../../../types/market";
import { styles } from "./marketDetailStyles";

export function CarouselSlide({
  children,
  index,
  scrollX,
  width,
}: {
  children: React.ReactNode;
  index: number;
  scrollX: SharedValue<number>;
  width: number;
}) {
  const safeWidth = Math.max(width, 1);
  const animatedStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      scrollX.value,
      [(index - 1) * safeWidth, index * safeWidth, (index + 1) * safeWidth],
      [0.94, 1, 0.94],
      Extrapolation.CLAMP,
    );
    const opacity = interpolate(
      scrollX.value,
      [(index - 1) * safeWidth, index * safeWidth, (index + 1) * safeWidth],
      [0.78, 1, 0.78],
      Extrapolation.CLAMP,
    );
    return {
      opacity,
      transform: [{ scale }],
    };
  });

  return (
    <Animated.View
      style={[{ width, height: width, overflow: "hidden" }, animatedStyle]}
    >
      {children}
    </Animated.View>
  );
}

export function CenterBadge({ label }: { label: string }) {
  return (
    <View pointerEvents="none" style={styles.centerBadge}>
      <AppText variant="title" style={styles.centerBadgeText}>
        {label}
      </AppText>
    </View>
  );
}

export function StatusBanner({
  icon,
  title,
  text,
  warn = false,
}: {
  icon: "check" | "schedule";
  title: string;
  text: string;
  warn?: boolean;
}) {
  return (
    <View style={[styles.banner, warn ? styles.bannerWarn : null]}>
      <View style={[styles.bannerIcon, warn ? styles.bannerIconWarn : null]}>
        <AppIcon name={icon} size={16} color={theme.colors.onPrimary} />
      </View>
      <View style={styles.bannerTextWrap}>
        <AppText
          variant="label"
          weight="bold"
          style={warn ? styles.bannerTitleWarn : null}
        >
          {title}
        </AppText>
        <AppText
          variant="caption"
          tone="muted"
          weight="regular"
          style={[styles.bannerText, warn ? styles.bannerTextWarn : null]}
        >
          {text}
        </AppText>
      </View>
    </View>
  );
}

export function CommentsSection({
  afterPlace = false,
  isPostMine = false,
  comments,
  onEdit,
  onDelete,
}: {
  /** 바로 위에 수령 장소 줄이 있으면 그 줄에 붙여 선이 두 번 겹치지 않게 한다. */
  afterPlace?: boolean;
  /** 내 나눔 글이면 내 댓글에 '작성자' 표시를 붙인다. 서버가 댓글 쓴 사람 id 를 주지 않아 이 경우만 알 수 있다. */
  isPostMine?: boolean;
  comments: MarketDetailComment[];
  onEdit: (comment: MarketDetailComment) => void;
  onDelete: (comment: MarketDetailComment) => void;
}) {
  const activeCount = comments.filter((comment) => !comment.isDeleted).length;

  return (
    <View
      style={[styles.comments, afterPlace ? styles.commentsAfterPlace : null]}
      testID="market-comments"
    >
      <AppText variant="label" weight="bold" style={styles.commentCount}>
        댓글 {activeCount}
      </AppText>
      {/* 말풍선 없이 아바타 + 이름·시간 + 본문(인스타·당근 동네생활 방식). 서버에 답글·좋아요가 없어 두지 않는다. */}
      {comments.map((comment) => (
        <View
          key={comment.id}
          style={styles.commentRow}
          testID={`market-comment-${comment.id}`}
        >
          <Avatar name={comment.authorName} size={32} />
          <View style={styles.commentBody}>
            <View style={styles.commentHead}>
              <AppText variant="caption" weight="bold" tone="primary">
                {comment.authorName}
              </AppText>
              {isPostMine && comment.isMine && !comment.isDeleted ? (
                <View
                  style={styles.authorTag}
                  testID={`market-comment-author-${comment.id}`}
                >
                  <AppText variant="caption" weight="bold" tone="brand">
                    작성자
                  </AppText>
                </View>
              ) : null}
              <AppText variant="caption" tone="muted" weight="regular">
                {comment.isEdited
                  ? `${comment.createdLabel} · 수정됨`
                  : comment.createdLabel}
              </AppText>
            </View>
            {comment.isDeleted ? (
              <AppText
                variant="label"
                tone="muted"
                weight="regular"
                style={[styles.commentText, styles.deletedComment]}
              >
                삭제된 댓글이에요
              </AppText>
            ) : (
              <>
                <AppText
                  variant="label"
                  weight="regular"
                  style={styles.commentText}
                >
                  {comment.content}
                </AppText>
                {comment.isMine ? (
                  <View style={styles.commentActions}>
                    <CommentTextAction
                      testID={`market-comment-edit-${comment.id}`}
                      accessibilityLabel={`댓글 수정 ${comment.content}`}
                      label="수정"
                      onPress={() => onEdit(comment)}
                    />
                    <AppText variant="caption" tone="muted" weight="regular">
                      ·
                    </AppText>
                    <CommentTextAction
                      testID={`market-comment-delete-${comment.id}`}
                      accessibilityLabel={`댓글 삭제 ${comment.content}`}
                      label="삭제"
                      onPress={() => onDelete(comment)}
                    />
                  </View>
                ) : null}
              </>
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

/** 댓글 아래 작은 회색 글자 동작(수정·삭제). */
function CommentTextAction({
  label,
  accessibilityLabel,
  onPress,
  testID,
}: {
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      hitSlop={10}
      onPress={onPress}
      style={({ pressed }) => (pressed ? styles.commentActionPressed : null)}
      testID={testID}
    >
      <AppText variant="caption" tone="muted" weight="regular">
        {label}
      </AppText>
    </Pressable>
  );
}
