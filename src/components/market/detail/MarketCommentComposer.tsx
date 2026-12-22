import { LinearGradient } from "expo-linear-gradient";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { AppText, ConfirmDialog } from "@/components/ui";
import { TextInput } from "@/components/ui/text";
import { theme } from "@/constants/theme";
import {
  useAndroidBottomInset,
  withBottomInset,
} from "@/hooks/useAndroidBottomInset";
import { MARKET_COMMENT_MAX_LENGTH } from "@/types/market";
import { styles } from "./marketDetailStyles";
import type { MarketCommentComposerState } from "./useMarketCommentComposer";

/** 아래에 떠 있는 댓글 입력칸. 끝난 나눔은 안내만 보인다. */
export function MarketCommentComposer({
  composer,
  isOwn,
  isDone,
}: {
  composer: MarketCommentComposerState;
  isOwn: boolean;
  isDone: boolean;
}) {
  const androidBottomInset = useAndroidBottomInset();
  const {
    inputRef,
    comment,
    setComment,
    isEditing,
    replyTarget,
    canWrite,
    isPending,
    onSubmit,
    onCancel,
  } = composer;
  return (
    <KeyboardAvoidingView
      // 안드로이드도 padding: 화면 끝까지 그리는 지금은 시스템이 키보드만큼 화면을 줄여 주지 않는다.
      behavior="padding"
      pointerEvents="box-none"
      style={styles.composer}
    >
      <View
        pointerEvents="box-none"
        style={withBottomInset(styles.composerInner, androidBottomInset)}
      >
        <LinearGradient
          colors={[
            "rgba(246,247,249,0)",
            "rgba(246,247,249,0.78)",
            "rgba(246,247,249,0.96)",
          ]}
          locations={[0, 0.38, 1]}
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          testID="market-detail-composer-gradient"
        />
        {isDone ? (
          <View style={styles.composerClosed} testID="market-comment-closed">
            <AppText variant="label" tone="muted">
              나눔이 끝나 댓글을 쓸 수 없어요
            </AppText>
          </View>
        ) : (
          <View style={styles.composerField}>
            {isEditing || replyTarget ? (
              <Pressable
                accessibilityRole="button"
                onPress={onCancel}
                hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                style={styles.cancelEdit}
                testID="market-comment-cancel"
              >
                <AppText variant="label" weight="semibold">
                  {isEditing ? "수정 취소" : "답글 취소"}
                </AppText>
              </Pressable>
            ) : null}
            <TextInput
              ref={inputRef}
              testID="market-comment-input"
              accessibilityLabel={
                isEditing
                  ? "고칠 댓글 내용"
                  : replyTarget
                    ? "답글 내용"
                    : "댓글 내용"
              }
              // 글쓴이가 답글 대상을 고르지 않았으면 들어온 글자도 받지 않는다
              value={canWrite ? comment : ""}
              onChangeText={canWrite ? setComment : undefined}
              editable={!isPending && canWrite}
              maxLength={MARKET_COMMENT_MAX_LENGTH}
              placeholder={
                isEditing
                  ? "댓글을 수정해주세요"
                  : replyTarget
                    ? `${replyTarget.authorName}님에게 답글 달기`
                    : isOwn
                      ? "받은 댓글에 '답글 달기'로 대화해요"
                      : "댓글을 입력해주세요"
              }
              placeholderTextColor={theme.colors.textMuted}
              style={styles.commentInput}
            />
            <Pressable
              testID="market-comment-submit"
              accessibilityRole="button"
              accessibilityLabel={
                isEditing
                  ? "댓글 수정"
                  : replyTarget
                    ? "답글 등록"
                    : "댓글 등록"
              }
              onPress={onSubmit}
              disabled={!comment.trim() || isPending || !canWrite}
              hitSlop={4}
              style={styles.sendButton}
            >
              {/* 알약 입력칸 안에 동그란 버튼을 또 넣지 않고, 무엇을 하는지 바로 읽히는 글자 버튼으로 둔다 */}
              {isPending ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : (
                <AppText
                  variant="label"
                  weight="semibold"
                  tone={comment.trim() && canWrite ? "brand" : "muted"}
                >
                  {isEditing ? "수정" : "등록"}
                </AppText>
              )}
            </Pressable>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

/** 쓰던 글 지우기 확인과 댓글 삭제 확인. */
export function MarketCommentDialogs({
  composer,
}: {
  composer: MarketCommentComposerState;
}) {
  const {
    draftGuard,
    setDraftGuard,
    deleteTarget,
    setDeleteTarget,
    onConfirmDelete,
  } = composer;
  return (
    <>
      <ConfirmDialog
        visible={draftGuard !== null}
        title="쓰던 글을 지울까요?"
        message="지금 쓰던 댓글은 저장되지 않아요."
        confirmText="지우기"
        cancelText="계속 쓰기"
        danger
        onCancel={() => setDraftGuard(null)}
        onConfirm={() => {
          const guard = draftGuard;
          setDraftGuard(null);
          guard?.run();
        }}
      />
      <ConfirmDialog
        visible={deleteTarget !== null}
        title="댓글을 삭제할까요?"
        message={
          deleteTarget?.replies?.length
            ? "삭제한 댓글은 되돌릴 수 없어요. 달린 답글은 그대로 남아요."
            : "삭제한 댓글은 되돌릴 수 없어요."
        }
        confirmText="삭제"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={onConfirmDelete}
      />
    </>
  );
}
