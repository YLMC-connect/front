import { useRef, useState } from "react";
import type { TextInput } from "@/components/ui/text";
import {
  useCreateMarketComment,
  useDeleteMarketComment,
  useUpdateMarketComment,
} from "@/hooks/useMarket";
import type { MarketDetail, MarketDetailComment } from "@/types/market";

/** 나눔 상세의 댓글 쓰기·답글·수정·삭제 상태. 쓰던 글이 지워지는 동작은 먼저 묻는다. */
export function useMarketCommentComposer(
  id: string,
  market: MarketDetail | undefined,
) {
  const createComment = useCreateMarketComment(id);
  const updateComment = useUpdateMarketComment(id);
  const deleteComment = useDeleteMarketComment(id);
  const [comment, setComment] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  // 답글을 다는 최상위 댓글. null 이면 새 댓글(글쓴이는 새 댓글을 못 쓴다).
  const [replyTarget, setReplyTarget] = useState<MarketDetailComment | null>(
    null,
  );
  const commentInputRef = useRef<TextInput>(null);
  // 지울 댓글. null 이면 확인 창이 닫혀 있다.
  const [deleteCommentTarget, setDeleteCommentTarget] =
    useState<MarketDetailComment | null>(null);
  // 쓰던 글을 지워도 되는지 묻는 중. 지우면 이어서 할 동작(답글·수정)을 담는다.
  const [draftGuard, setDraftGuard] = useState<{ run: () => void } | null>(
    null,
  );
  const isOwn = market?.isMine ?? false;
  const isDone = market?.status === "done";
  const isPending = createComment.isPending || updateComment.isPending;
  // 글쓴이는 받은 댓글에 답글로만 대화한다(서버도 글쓴이의 새 댓글을 막는다)
  // 끝난 나눔은 지난 댓글만 보인다
  const canWrite =
    !isDone && (!isOwn || replyTarget !== null || editingCommentId !== null);
  const resetCommentErrors = () => {
    createComment.reset();
    updateComment.reset();
    deleteComment.reset();
  };
  const resetCommentComposer = () => {
    setComment("");
    setEditingCommentId(null);
    setReplyTarget(null);
    // 글쓴이는 답글을 마치면 쓸 곳이 없으므로 입력칸에 남은 포커스도 거둔다
    if (isOwn) commentInputRef.current?.blur();
  };
  const onSubmitComment = () => {
    if (!comment.trim() || !canWrite) return;
    resetCommentErrors();
    if (editingCommentId) {
      updateComment.mutate(
        { commentId: editingCommentId, content: comment },
        { onSuccess: resetCommentComposer },
      );
      return;
    }
    createComment.mutate(
      { content: comment, parentId: replyTarget?.id },
      { onSuccess: resetCommentComposer },
    );
  };
  /** 쓰던 글이 지워지는 동작이면 먼저 묻고, 아니면 바로 한다. */
  const guardDraft = (run: () => void) => {
    const original = editingCommentId
      ? ((market?.comments ?? [])
          .flatMap((item) => [item, ...(item.replies ?? [])])
          .find((item) => item.id === editingCommentId)?.content ?? "")
      : "";
    if (comment.trim() && comment !== original) setDraftGuard({ run });
    else run();
  };
  const startReply = (target: MarketDetailComment) => {
    setEditingCommentId(null);
    setReplyTarget(target);
    setComment("");
    commentInputRef.current?.focus();
  };
  const startEdit = (target: MarketDetailComment) => {
    setReplyTarget(null);
    setEditingCommentId(target.id);
    setComment(target.content ?? "");
    commentInputRef.current?.focus();
  };
  const onReplyComment = (target: MarketDetailComment) => {
    // 같은 댓글에 이미 답글을 쓰는 중이면 그대로 이어 쓴다
    if (replyTarget?.id === target.id) commentInputRef.current?.focus();
    else guardDraft(() => startReply(target));
  };
  const onEditComment = (target: MarketDetailComment) => {
    if (editingCommentId === target.id) commentInputRef.current?.focus();
    else guardDraft(() => startEdit(target));
  };
  const onConfirmDeleteComment = () => {
    const target = deleteCommentTarget;
    setDeleteCommentTarget(null);
    if (!target) return;
    resetCommentErrors();
    deleteComment.mutate(target.id, {
      onSuccess: () => {
        if (editingCommentId === target.id || replyTarget?.id === target.id) {
          resetCommentComposer();
        }
      },
    });
  };

  return {
    inputRef: commentInputRef,
    comment,
    setComment,
    isEditing: editingCommentId !== null,
    replyTarget,
    canWrite,
    isPending,
    isError:
      createComment.isError || updateComment.isError || deleteComment.isError,
    onSubmit: onSubmitComment,
    onCancel: resetCommentComposer,
    onReply: onReplyComment,
    onEdit: onEditComment,
    deleteTarget: deleteCommentTarget,
    setDeleteTarget: setDeleteCommentTarget,
    onConfirmDelete: onConfirmDeleteComment,
    draftGuard,
    setDraftGuard,
  };
}

export type MarketCommentComposerState = ReturnType<
  typeof useMarketCommentComposer
>;
