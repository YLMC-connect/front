import { AppIcon } from "@/components/ui/app-icon";
import { View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";
import { AppText, CommentBubble } from "../../ui";
import { theme } from "../../../constants/theme";
import type { MarketDetailComment } from "../../../types/market";
import { styles } from "./marketDetailStyles";
import { formatRelativeTime } from "../../../lib/relativeTime";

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

/** 남은(지우지 않은) 댓글·답글 수. */
export function countActiveComments(comments: MarketDetailComment[]) {
  return comments.reduce(
    (total, comment) =>
      total +
      (comment.isDeleted ? 0 : 1) +
      (comment.replies ?? []).filter((reply) => !reply.isDeleted).length,
    0,
  );
}

/**
 * 나눔 댓글. 최상위 댓글 하나가 '글쓴이 ↔ 댓글 쓴 사람' 대화이고, 대화는 그 아래 답글로 잇는다(한 단계).
 * 서버가 볼 수 있는 댓글만 준다: 글쓴이는 모든 댓글, 다른 사람은 자기 댓글과 그 답글만.
 */
export function CommentsSection({
  afterPlace = false,
  isPostMine = false,
  comments,
  onReply,
  onEdit,
  onDelete,
  onReport,
}: {
  /** 바로 위에 수령 장소 줄이 있으면 그 줄에 붙여 선이 두 번 겹치지 않게 한다. */
  afterPlace?: boolean;
  /** 내 나눔 글이면 안내 문구를 글쓴이 쪽으로 바꾼다. */
  isPostMine?: boolean;
  /** 최상위 댓글과 그 답글(`replies`). */
  comments: MarketDetailComment[];
  /** 최상위 댓글의 '답글 달기'. 지운 댓글에는 두지 않는다. 끝난 나눔이면 비워 답글·수정을 숨긴다. */
  onReply?: (comment: MarketDetailComment) => void;
  onEdit?: (comment: MarketDetailComment) => void;
  onDelete: (comment: MarketDetailComment) => void;
  /** 남의 댓글 ⋯ 메뉴에서 신고한다. */
  onReport?: (comment: MarketDetailComment) => void;
}) {
  const activeCount = countActiveComments(comments);

  const renderComment = (comment: MarketDetailComment, reply: boolean) => (
    <CommentBubble
      key={comment.id}
      name={comment.authorName}
      time={
        comment.isEdited
          ? `${formatRelativeTime(comment.createdAt)} · 수정됨`
          : formatRelativeTime(comment.createdAt)
      }
      reply={reply}
      author={comment.isPostAuthor && !comment.isDeleted}
      mine={comment.isMine && !comment.isDeleted}
      actionLabel={comment.content}
      onReply={
        onReply && !reply && !comment.isDeleted
          ? () => onReply(comment)
          : undefined
      }
      onEdit={onEdit ? () => onEdit(comment) : undefined}
      onDelete={() => onDelete(comment)}
      onMore={
        onReport && !comment.isMine && !comment.isDeleted
          ? () => onReport(comment)
          : undefined
      }
      style={reply ? styles.replyRow : styles.commentRow}
      testID={`market-comment-${comment.id}`}
    >
      {comment.isDeleted ? (
        <AppText
          variant="label"
          tone="muted"
          weight="regular"
          style={styles.deletedComment}
        >
          삭제된 댓글이에요
        </AppText>
      ) : (
        comment.content
      )}
    </CommentBubble>
  );

  return (
    <View
      style={[styles.comments, afterPlace ? styles.commentsAfterPlace : null]}
      testID="market-comments"
    >
      <AppText variant="label" weight="bold" style={styles.commentCount}>
        댓글 {activeCount}
      </AppText>
      {/* 댓글은 글쓴이와 댓글 쓴 사람만 본다. 다른 사람에게 보이지 않는다는 걸 먼저 알린다 */}
      <View style={styles.commentPrivacy} testID="market-comments-privacy">
        <AppIcon name="lock" size={14} color={theme.colors.textMuted} />
        <AppText variant="caption" tone="muted" weight="regular">
          {isPostMine
            ? "댓글은 나와 댓글 쓴 분만 볼 수 있어요"
            : "댓글은 글쓴이와 나만 볼 수 있어요"}
        </AppText>
      </View>
      {comments.length === 0 ? (
        <AppText
          variant="label"
          tone="muted"
          weight="regular"
          style={styles.commentEmpty}
          testID="market-comments-empty"
        >
          {isPostMine
            ? "아직 받은 댓글이 없어요"
            : "궁금한 점이나 나눔 신청을 댓글로 남겨 보세요"}
        </AppText>
      ) : null}
      {/* 공통 댓글(말풍선 없음): 아바타 + 이름·작성자·시간 + 본문 + 답글 달기·수정·삭제. 답글은 들여 쓴다. */}
      {comments.map((comment) => (
        <View key={comment.id} testID={`market-thread-${comment.id}`}>
          {renderComment(comment, false)}
          {(comment.replies ?? []).map((reply) => renderComment(reply, true))}
        </View>
      ))}
    </View>
  );
}
