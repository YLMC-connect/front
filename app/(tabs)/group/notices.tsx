import { BlurTargetView } from "expo-blur";
import { FLOATING_BOTTOM_BAR_INSET } from "@/components/ui/floating-bottom-bar";
import { InfoBox } from "@/components/ui/info-box";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState, useRef } from "react";
import {
  Alert,
  Keyboard,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { Screen } from "../../../src/components/layout/Screen";
import {
  AppText,
  Button,
  Card,
  ConfirmDialog,
  Empty,
  ErrorState,
  FadeInList,
  FloatingBottomBar,
  ListSkeleton,
  MotionPressable,
  ModalFormSection as Section,
  ModalFormTextInput as FormInput,
  GlassTopBar,
  Skeleton,
  Toast,
  useGlassTopBarScroll,
} from "../../../src/components/ui";
import {
  ReportSheet,
  type ReportTarget,
} from "../../../src/components/report/ReportSheet";
import { theme } from "../../../src/constants/theme";
import {
  useCreateGroupNotice,
  useDeleteGroupNotice,
  useGroupDetail,
  useUpdateGroupNotice,
} from "../../../src/hooks/useGroups";
import { SAVING_MESSAGE, useStepForm } from "../../../src/hooks/useStepForm";
import { PageScrollView } from "../../../src/components/ui/no-scroll-edge";
import { useRouteBase } from "../../../src/lib/routeBase";
import { usePullRefresh } from "../../../src/hooks/usePullRefresh";
import { formatRelativeTime } from "../../../src/lib/relativeTime";
import { isQueryFailed } from "../../../src/lib/queryState";

/**
 * `/group/notices?id=` 는 지난 공지 목록, `&mode=write` 는 새 공지 쓰기,
 * `&noticeId=` 는 그 공지 수정 폼이다.
 */
/** 알림이 떠 있는 시간. 다른 화면(`group/[id]`)과 맞춘다. */
const TOAST_MS = 2400;

export default function GroupNoticesScreenRoute() {
  const params = useLocalSearchParams<{
    id?: string;
    noticeId?: string;
    mode?: string;
  }>();
  const groupId = params.id ?? "1";
  if (params.noticeId || params.mode === "write") {
    return <GroupNoticeForm groupId={groupId} noticeId={params.noticeId} />;
  }
  return <GroupNoticeList groupId={groupId} />;
}

/** 지난 공지 목록. 소모임장은 맨 위 '새 공지 쓰기'와 카드를 눌러 고치기, 멤버는 읽기만. */
function GroupNoticeList({ groupId }: { groupId: string }) {
  const router = useRouter();
  const routeBase = useRouteBase();
  const detail = useGroupDetail(groupId);
  const isLeader = detail.data?.isLeader ?? false;
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [reportedMessage, setReportedMessage] = useState<string>();
  // 알림은 잠깐 보이고 사라진다. 다시 신고하면 앞 타이머를 지우고 새로 센다.
  useEffect(() => {
    if (!reportedMessage) return;
    const timer = setTimeout(() => setReportedMessage(undefined), TOAST_MS);
    return () => clearTimeout(timer);
  }, [reportedMessage]);
  const notices = detail.data?.notices ?? [];
  const blurTarget = useRef<View | null>(null);
  const pull = usePullRefresh(() => detail.refetch());
  const glass = useGlassTopBarScroll({
    contentPaddingTop: theme.spacing[2],
  });

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        <BlurTargetView ref={blurTarget} style={styles.root}>
          {detail.isPending ? (
            <View style={glass.belowBarStyle}>
              <ListSkeleton
                rows={3}
                thumbnail={false}
                testID="group-notice-list-skeleton"
              />
            </View>
          ) : isQueryFailed(detail) || !detail.data ? (
            <View style={glass.belowBarStyle}>
              <ErrorState
                message="공지를 불러오지 못했어요. 다시 시도해주세요."
                error={detail.error}
                onRetry={() => void detail.refetch()}
              />
            </View>
          ) : (
            <PageScrollView
              {...glass.scrollProps}
              contentContainerStyle={[styles.listBody, glass.contentStyle]}
              refreshControl={
                <RefreshControl
                  refreshing={pull.refreshing}
                  onRefresh={pull.onRefresh}
                  tintColor={theme.colors.primary}
                  colors={[theme.colors.primary]}
                  progressViewOffset={glass.progressViewOffset}
                />
              }
              testID="group-notice-list"
            >
              {isLeader ? (
                <Button
                  testID="group-notice-write"
                  icon="add"
                  onPress={() =>
                    router.push(
                      `${routeBase}/group/notices?id=${groupId}&mode=write`,
                    )
                  }
                >
                  새 공지 쓰기
                </Button>
              ) : null}
              {notices.length === 0 ? (
                <Empty
                  size="section"
                  title="아직 공지가 없어요"
                  testID="group-notice-list-empty"
                />
              ) : (
                <FadeInList style={styles.noticeCards}>
                  {notices.map((notice) => {
                    const when = notice.isEdited
                      ? `${formatRelativeTime(notice.createdAt)} · 수정됨`
                      : formatRelativeTime(notice.createdAt);
                    return isLeader ? (
                      <Card
                        key={notice.id}
                        variant="press"
                        accessibilityLabel={`${notice.title}, ${when}. 공지 수정`}
                        onPress={() =>
                          router.push(
                            `${routeBase}/group/notices?id=${groupId}&noticeId=${notice.id}`,
                          )
                        }
                        testID={`group-notice-card-${notice.id}`}
                      >
                        <AppText
                          variant="body"
                          weight="semibold"
                          numberOfLines={1}
                        >
                          {notice.title}
                        </AppText>
                        {notice.preview ? (
                          <AppText
                            variant="label"
                            tone="muted"
                            numberOfLines={2}
                          >
                            {notice.preview}
                          </AppText>
                        ) : null}
                        <AppText
                          variant="caption"
                          tone="muted"
                          style={styles.noticeWhen}
                        >
                          {when}
                        </AppText>
                      </Card>
                    ) : (
                      // 멤버는 고칠 수 없으니 누르기 없이 내용을 다 보여 준다.
                      <Card
                        key={notice.id}
                        variant="view"
                        testID={`group-notice-card-${notice.id}`}
                      >
                        <AppText variant="body" weight="semibold">
                          {notice.title}
                        </AppText>
                        <AppText
                          variant="caption"
                          tone="muted"
                          style={styles.noticeWhenTop}
                        >
                          {when}
                        </AppText>
                        <AppText variant="body" style={styles.noticeContent}>
                          {notice.content}
                        </AppText>
                        {/* 앱 심사 1.2: 다른 사람이 쓴 글은 신고할 수 있어야 한다. */}
                        <MotionPressable
                          accessibilityLabel={`${notice.title} 공지 신고`}
                          accessibilityRole="button"
                          onPress={() =>
                            setReportTarget({
                              type: "COMMUNION_NOTICE",
                              id: notice.id,
                            })
                          }
                          style={styles.noticeReport}
                          testID={`group-notice-report-${notice.id}`}
                        >
                          <AppText
                            variant="label"
                            weight="semibold"
                            tone="muted"
                          >
                            신고
                          </AppText>
                        </MotionPressable>
                      </Card>
                    );
                  })}
                </FadeInList>
              )}
            </PageScrollView>
          )}
        </BlurTargetView>
        <ReportSheet
          target={reportTarget}
          onClose={() => setReportTarget(null)}
          onReported={() => {
            setReportTarget(null);
            setReportedMessage("신고가 접수됐어요. 확인 후 조치할게요.");
          }}
        />
        <Toast message={reportedMessage} />
        <GlassTopBar
          title="공지"
          back
          onBack={() => router.back()}
          testID="group-notice-list-header"
          blurTarget={blurTarget}
        />
      </View>
    </Screen>
  );
}

/**
 * 공지 쓰기·수정 폼. 저장하면 목록으로 돌아간다.
 * 글쓴이 관리 동작은 삭제 하나라 저장 버튼 아래 빨간 글자 버튼 하나로 둔다.
 * 쓰던 내용이 있으면 닫을 때(‹·뒤로·밀어 닫기) "작성 중인 내용이 사라져요" 확인을 먼저 띄운다.
 */
function GroupNoticeForm({
  groupId,
  noticeId,
}: {
  groupId: string;
  noticeId?: string;
}) {
  const router = useRouter();
  const isEdit = Boolean(noticeId);
  const detail = useGroupDetail(groupId);
  const createNotice = useCreateGroupNotice(groupId);
  const updateNotice = useUpdateGroupNotice(groupId);
  const deleteNotice = useDeleteGroupNotice(groupId);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [showDelete, setShowDelete] = useState(false);
  const blurTarget = useRef<View | null>(null);
  const glass = useGlassTopBarScroll();
  const [syncedDetail, setSyncedDetail] = useState<typeof detail.data>();
  const original = noticeId
    ? detail.data?.notices.find(({ id }) => id === noticeId)
    : undefined;

  if (noticeId && detail.data && detail.data !== syncedDetail) {
    // 앱을 벗어났다 돌아오면 상세를 다시 받는다. 그사이 고치던 글이 있으면 덮어쓰지 않는다.
    const previous = syncedDetail?.notices.find(({ id }) => id === noticeId);
    const edited =
      previous !== undefined &&
      (title !== previous.title || body !== previous.content);
    setSyncedDetail(detail.data);
    if (original && !edited) {
      setTitle(original.title);
      setBody(original.content);
    }
  }

  const isDirty = original
    ? title !== original.title || body !== original.content
    : Boolean(title.trim() || body.trim());
  const isPending = createNotice.isPending || updateNotice.isPending;
  const form = useStepForm({
    total: 1,
    isDirty,
    busy: isPending || deleteNotice.isPending,
  });
  const leaveForm = () => form.leave(() => router.back());
  const waitingNotice = isEdit && detail.isPending;

  const isFilled = Boolean(title.trim() && body.trim());
  const onSubmit = () => {
    if (!isFilled || isPending) return;
    const onSuccess = leaveForm;
    if (noticeId) {
      updateNotice.mutate({ noticeId, title, content: body }, { onSuccess });
      return;
    }
    createNotice.mutate({ title, content: body }, { onSuccess });
  };
  const onConfirmDelete = () => {
    if (!noticeId || deleteNotice.isPending) return;
    deleteNotice.mutate(noticeId, {
      onSuccess: () => {
        setShowDelete(false);
        leaveForm();
      },
      onError: () => {
        setShowDelete(false);
        Alert.alert(
          "삭제 실패",
          "공지를 삭제하지 못했어요. 다시 시도해주세요.",
        );
      },
    });
  };

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        <BlurTargetView ref={blurTarget} style={styles.root}>
          <PageScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            {...glass.scrollProps}
            contentContainerStyle={[
              styles.body,
              { flexGrow: 1 },
              glass.contentStyle,
            ]}
          >
            {waitingNotice ? (
              <View style={styles.formSkeleton} testID="group-notice-skeleton">
                <Skeleton height={56} />
                <Skeleton height={120} radius={theme.radius.md} />
                <Skeleton height={300} radius={theme.radius.md} />
              </View>
            ) : (
              <Pressable
                accessible={false}
                onPress={Keyboard.dismiss}
                style={{ flexGrow: 1 }}
              >
                <InfoBox
                  description="등록하면 소모임 화면 맨 위에 보여요. 멤버만 볼 수 있어요."
                  style={styles.noticeBox}
                />

                <Section card label="제목" required>
                  <FormInput
                    style={styles.cardField}
                    testID="group-notice-title-input"
                    value={title}
                    onChangeText={setTitle}
                    accessibilityLabel="공지 제목"
                    placeholder="공지 제목을 입력해주세요"
                    minLength={1}
                    maxLength={30}
                  />
                </Section>

                <Section card label="내용" required>
                  <FormInput
                    testID="group-notice-content-input"
                    value={body}
                    onChangeText={setBody}
                    multiline
                    placeholder={
                      "공지 내용을 입력해주세요\n예) 이번 주 모임은 토요일 오후 2시, 교회 2층에서 해요."
                    }
                    accessibilityLabel="공지 내용"
                    minLength={1}
                    maxLength={500}
                    textAlignVertical="top"
                    style={[styles.cardField, styles.textarea]}
                  />
                </Section>

                {createNotice.isError || updateNotice.isError ? (
                  <AppText
                    accessibilityRole="alert"
                    variant="label"
                    tone="danger"
                    style={styles.errorText}
                  >
                    공지를 저장하지 못했어요. 다시 시도해주세요.
                  </AppText>
                ) : null}
              </Pressable>
            )}
          </PageScrollView>
        </BlurTargetView>
        <GlassTopBar
          title={isEdit ? "공지 수정" : "공지 작성"}
          back
          onBack={form.requestClose}
          testID="group-notice-header"
          blurTarget={blurTarget}
        />

        {isEdit ? (
          <FloatingBottomBar testID="group-notice-bottom-bar">
            <Button
              disabled={!isFilled || waitingNotice}
              loading={isPending}
              onPress={onSubmit}
              testID="group-notice-submit"
            >
              저장하기
            </Button>
            {/* 닫기(✕) 옆 작은 글자 대신 저장 아래에 두어 잘못 누르지 않게 한다. */}
            <MotionPressable
              accessibilityRole="button"
              accessibilityLabel="공지 삭제"
              disabled={deleteNotice.isPending}
              onPress={() => setShowDelete(true)}
              style={styles.deleteAction}
              testID="group-notice-delete"
            >
              <AppText variant="label" weight="semibold" tone="danger">
                공지 삭제
              </AppText>
            </MotionPressable>
          </FloatingBottomBar>
        ) : (
          <FloatingBottomBar
            label="공지 등록"
            disabled={!isFilled}
            loading={isPending}
            onPress={onSubmit}
            testID="group-notice-submit"
          />
        )}

        <Toast
          message={form.waitingToFinish ? SAVING_MESSAGE : undefined}
          icon="schedule"
          offset={
            // 수정할 때는 저장 버튼 아래에 '공지 삭제' 줄이 더 있다.
            FLOATING_BOTTOM_BAR_INSET + (isEdit ? theme.layout.touchTarget : 0)
          }
        />
        <ConfirmDialog
          visible={showDelete}
          loading={deleteNotice.isPending}
          title="공지를 삭제할까요?"
          message="삭제한 공지는 되돌릴 수 없어요."
          confirmText="삭제"
          danger
          onCancel={() => setShowDelete(false)}
          onConfirm={onConfirmDelete}
        />
        <ConfirmDialog
          visible={form.closeConfirm.visible}
          title="작성 중인 내용이 사라져요"
          message="지금 닫으면 입력한 내용은 저장되지 않아요."
          confirmText="닫기"
          cancelText="계속 쓰기"
          danger
          onCancel={form.closeConfirm.onCancel}
          onConfirm={form.closeConfirm.onConfirm}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  deleteAction: {
    minHeight: theme.layout.touchTarget,
    alignSelf: "center",
    justifyContent: "center",
    paddingHorizontal: theme.spacing[4],
    marginTop: theme.spacing[2],
  },
  listBody: {
    paddingHorizontal: theme.layout.screenX,
    paddingBottom: theme.spacing[8],
    gap: theme.spacing[4],
  },
  noticeCards: {
    gap: theme.spacing[3],
  },
  noticeWhen: {
    marginTop: theme.spacing[2],
  },
  noticeWhenTop: {
    marginTop: theme.spacing[1],
  },
  noticeContent: {
    marginTop: theme.spacing[3],
  },
  noticeReport: {
    alignSelf: "flex-end",
    minWidth: theme.layout.touchTarget,
    minHeight: theme.layout.touchTarget,
    alignItems: "flex-end",
    justifyContent: "center",
    marginBottom: -theme.spacing[2],
  },
  body: {
    paddingBottom: FLOATING_BOTTOM_BAR_INSET,
  },
  noticeBox: {
    marginHorizontal: theme.layout.screenX,
    marginBottom: theme.spacing[4],
  },
  cardField: { marginHorizontal: 0 },
  // 공지 본문은 길게 쓰므로 기본 여러 줄 높이(132)보다 넉넉히 둔다.
  textarea: {
    minHeight: 250,
    lineHeight: theme.typography.body.lineHeight,
  },
  // 등록 창(StepFormLayout)의 오류 문구와 같은 자리·모양.
  errorText: {
    marginHorizontal: theme.layout.screenX,
    marginTop: theme.spacing[3],
  },
  formSkeleton: {
    paddingHorizontal: theme.layout.screenX,
    gap: theme.spacing[4],
  },
});
