import { BlurTargetView } from "expo-blur";
import { InfoBox } from "@/components/ui/info-box";
import { prayerApiErrorMessages } from "../../../src/constants/apiErrorMessages";
import { getApiErrorMessage } from "../../../src/lib/apiErrorMessage";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useState, useRef } from "react";
import { Alert, RefreshControl, StyleSheet, View } from "react-native";
import { Screen } from "../../../src/components/layout/Screen";
import {
  AppText,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Empty,
  ErrorState,
  FadeInList,
  ListSkeleton,
  ModalFormTextInput,
  Toast,
  GlassTopBar,
  useGlassTopBarScroll,
} from "../../../src/components/ui";
import { theme } from "../../../src/constants/theme";
import { SAVING_MESSAGE, useStepForm } from "../../../src/hooks/useStepForm";
import { useRequestPrayerTopicAnswer } from "../../../src/hooks/usePrayers";
import { fetchMyPrayerTopics } from "../../../src/services/prayerService";
import type {
  PrayerTopicDto,
  PrayerTopicStatus,
} from "../../../src/types/prayerApi";
import { PageScrollView } from "../../../src/components/ui/no-scroll-edge";
import { usePullRefresh } from "../../../src/hooks/usePullRefresh";
import { isQueryFailed } from "../../../src/lib/queryState";

const TOAST_MS = 2400;

type RequestStatusTone = "info" | "neutral" | "warning" | "danger";

const topicStatusLabel: Record<
  PrayerTopicStatus,
  { label: string; tone: RequestStatusTone }
> = {
  REVIEW: { label: "검토중", tone: "warning" },
  OPEN: { label: "공개중", tone: "info" },
  REJECTED: { label: "반려", tone: "danger" },
  ANSWER_REQUESTED: { label: "응답 요청", tone: "neutral" },
  ANSWERED: { label: "응답됨", tone: "info" },
  HIDDEN: { label: "숨김", tone: "neutral" },
};

/** 상태마다 지금 할 수 있는 일을 한 줄로 알려 준다(공개중은 버튼이 대신한다). */
function statusHint(topic: PrayerTopicDto): string | null {
  switch (topic.status) {
    case "REVIEW":
      return "승인되면 응답을 나눌 수 있어요";
    case "ANSWER_REQUESTED":
      return "관리자가 응답을 확인하고 있어요";
    case "REJECTED":
      return topic.rejectReason
        ? `반려 사유: ${topic.rejectReason}`
        : "공개되지 않았어요";
    case "ANSWERED":
      return topic.answerContent ? `응답: ${topic.answerContent}` : null;
    default:
      return null;
  }
}

export default function PrayerRequestScreenRoute() {
  const requestAnswerMutation = useRequestPrayerTopicAnswer();
  // 응답 입력칸을 연 카드. 한 번에 하나만 연다.
  const [openId, setOpenId] = useState<string | null>(null);
  const [answerContent, setAnswerContent] = useState("");
  const [toastMessage, setToastMessage] = useState<string>();

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(undefined), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const topics = useQuery({
    queryKey: ["prayer", "my-topics", "request-screen"],
    queryFn: fetchMyPrayerTopics,
  });
  const rows = topics.data ?? [];
  const blurTarget = useRef<View | null>(null);
  const pull = usePullRefresh(() => topics.refetch());
  const glass = useGlassTopBarScroll({
    contentPaddingTop: theme.spacing[1],
  });

  // 쓰던 응답이 있으면 화면을 나가기 전에도 확인 창을 띄운다.
  const form = useStepForm({
    total: 1,
    isDirty: openId !== null && answerContent.trim() !== "",
    busy: requestAnswerMutation.isPending,
  });
  /** 쓰던 응답을 지워도 되는지 묻는 중. 지우면 열 카드(없으면 닫기만). */
  const [discardFor, setDiscardFor] = useState<{ next: string | null } | null>(
    null,
  );

  const openAnswer = (id: string | null) => {
    setOpenId(id);
    setAnswerContent("");
  };
  const toggleAnswer = (id: string) => {
    if (requestAnswerMutation.isPending) return;
    const next = openId === id ? null : id;
    if (openId !== null && answerContent.trim()) setDiscardFor({ next });
    else openAnswer(next);
  };

  const sendAnswer = (topicId: string) => {
    const answer = answerContent.trim();
    if (!answer) return;
    requestAnswerMutation.mutate(
      { topicId, input: { answerContent: answer } },
      {
        onSuccess: () => {
          setToastMessage("응답완료를 요청했어요");
          setOpenId(null);
          setAnswerContent("");
        },
        onError: (err) => {
          Alert.alert(
            "요청 실패",
            getApiErrorMessage(
              err,
              prayerApiErrorMessages,
              "응답완료를 요청하지 못했어요. 다시 시도해주세요.",
            ),
          );
        },
      },
    );
  };

  const isEmpty = !topics.isPending && !topics.isError && rows.length === 0;

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        <BlurTargetView ref={blurTarget} style={styles.root}>
          <PageScrollView
            keyboardShouldPersistTaps="handled"
            {...glass.scrollProps}
            contentContainerStyle={[styles.body, glass.contentStyle]}
            refreshControl={
              <RefreshControl
                refreshing={pull.refreshing}
                onRefresh={pull.onRefresh}
                tintColor={theme.colors.primary}
                colors={[theme.colors.primary]}
                progressViewOffset={glass.progressViewOffset}
              />
            }
          >
            <InfoBox
              title="기도제목은 승인 후 공개돼요"
              description="이름·개인정보·민감한 표현을 관리자가 검토한 뒤 중보기도요원에게 보여 줘요."
              style={styles.notice}
            />

            {topics.isPending ? (
              <ListSkeleton rows={3} thumbnail={false} />
            ) : isQueryFailed(topics) ? (
              <ErrorState
                message="기도제목을 불러오지 못했어요. 다시 시도해주세요."
                error={topics.error}
                onRetry={() => void topics.refetch()}
              />
            ) : isEmpty ? (
              <Empty
                icon="hands-pray"
                title="등록된 기도제목이 없어요"
                description="기도제목을 작성하여 중보기도를 요청해보세요."
                actionLabel="기도제목 작성"
                onAction={() => router.push("/modal/prayer-new")}
                testID="prayer-request-empty"
              />
            ) : (
              <FadeInList style={styles.rowList}>
                {rows.map((topic) => {
                  const id = String(topic.id);
                  const status = topicStatusLabel[topic.status];
                  const canRequestAnswer = topic.status === "OPEN";
                  const open = canRequestAnswer && openId === id;
                  const hint = statusHint(topic);
                  return (
                    <Card
                      key={id}
                      variant="view"
                      testID={`prayer-request-item-${id}`}
                    >
                      <View style={styles.badgeRow}>
                        <Badge tone="neutral">{topic.categoryName}</Badge>
                        <Badge tone={status.tone}>{status.label}</Badge>
                      </View>
                      <AppText
                        variant="body"
                        weight="bold"
                        style={styles.title}
                      >
                        {topic.title}
                      </AppText>
                      <AppText
                        variant="label"
                        weight="regular"
                        tone="muted"
                        style={styles.desc}
                      >
                        {topic.content}
                      </AppText>
                      {hint ? (
                        <AppText
                          variant="caption"
                          weight="semibold"
                          tone="muted"
                          style={styles.statusHint}
                        >
                          {hint}
                        </AppText>
                      ) : null}

                      {canRequestAnswer ? (
                        <View style={styles.cardAction}>
                          <Button
                            variant="secondary"
                            onPress={() => toggleAnswer(id)}
                            testID={`prayer-request-open-${id}`}
                          >
                            {open ? "닫기" : "응답받았어요"}
                          </Button>
                        </View>
                      ) : null}

                      {open ? (
                        <View style={styles.answerForm}>
                          <View style={styles.answerHead}>
                            <AppText variant="label" weight="bold">
                              응답 내용
                            </AppText>
                            <AppText
                              variant="caption"
                              weight="semibold"
                              tone="muted"
                            >
                              {`${answerContent.length}/500`}
                            </AppText>
                          </View>
                          <ModalFormTextInput
                            accessibilityLabel="응답 내용"
                            multiline
                            maxLength={500}
                            onChangeText={setAnswerContent}
                            placeholder="어떻게 기도에 응답받으셨는지 나눠주세요"
                            style={styles.answerInput}
                            testID="prayer-request-answer"
                            textAlignVertical="top"
                            value={answerContent}
                          />
                          <Button
                            disabled={
                              !answerContent.trim() ||
                              requestAnswerMutation.isPending
                            }
                            loading={requestAnswerMutation.isPending}
                            onPress={() => sendAnswer(id)}
                            testID="prayer-request"
                          >
                            보내기
                          </Button>
                        </View>
                      ) : null}
                    </Card>
                  );
                })}
              </FadeInList>
            )}
          </PageScrollView>
        </BlurTargetView>
        <GlassTopBar
          title="내 기도제목"
          back
          onBack={form.requestClose}
          blurTarget={blurTarget}
          testID="prayer-request-top-bar"
        />
        <Toast
          message={form.waitingToFinish ? SAVING_MESSAGE : toastMessage}
          icon={form.waitingToFinish ? "schedule" : "check"}
        />
        <ConfirmDialog
          visible={discardFor !== null || form.closeConfirm.visible}
          title="쓰던 글을 지울까요?"
          message="지금 쓰던 응답은 저장되지 않아요."
          confirmText="지우기"
          cancelText="계속 쓰기"
          danger
          onCancel={() => {
            setDiscardFor(null);
            form.closeConfirm.onCancel();
          }}
          onConfirm={() => {
            if (!discardFor) {
              form.closeConfirm.onConfirm();
              return;
            }
            setDiscardFor(null);
            openAnswer(discardFor.next);
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  body: {
    flexGrow: 1,
    paddingHorizontal: theme.layout.screenX,
    paddingBottom: theme.spacing[10],
  },
  notice: {
    marginBottom: theme.spacing[4],
  },
  rowList: {
    gap: theme.spacing[3],
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: theme.spacing[2],
  },
  title: {
    marginTop: theme.spacing[2],
  },
  desc: {
    marginTop: theme.spacing[1],
  },
  statusHint: {
    marginTop: theme.spacing[2],
  },
  cardAction: {
    marginTop: theme.spacing[4],
  },
  answerHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  answerInput: {
    marginHorizontal: 0,
  },
  answerForm: {
    marginTop: theme.spacing[3],
    gap: theme.spacing[3],
  },
});
