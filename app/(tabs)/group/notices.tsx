import { BlurTargetView } from "expo-blur";
import { FLOATING_BOTTOM_BAR_INSET } from "@/components/ui/floating-bottom-bar";
import { InfoBox } from "@/components/ui/info-box";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState, useRef } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { Text } from "@/components/ui/text";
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
  MotionPressable,
  ModalFormSection as Section,
  ModalFormTextInput as FormInput,
  GlassTopBar,
  useGlassTopBarScroll,
} from "../../../src/components/ui";
import { theme } from "../../../src/constants/theme";
import {
  useCreateGroupNotice,
  useDeleteGroupNotice,
  useGroupDetail,
  useUpdateGroupNotice,
} from "../../../src/hooks/useGroups";
import { PageScrollView } from "../../../src/components/ui/no-scroll-edge";
import { useRouteBase } from "../../../src/lib/routeBase";

/**
 * `/group/notices?id=` 는 지난 공지 목록, `&mode=write` 는 새 공지 쓰기,
 * `&noticeId=` 는 그 공지 수정 폼이다.
 */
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
  const notices = detail.data?.notices ?? [];
  const blurTarget = useRef<View | null>(null);
  const glass = useGlassTopBarScroll({
    contentPaddingTop: theme.spacing[2],
    refreshable: true,
  });

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        <BlurTargetView ref={blurTarget} style={styles.root}>
          {detail.isPending ? (
            <View style={[styles.listLoading, glass.belowBarStyle]}>
              <ActivityIndicator color={theme.colors.primary} />
            </View>
          ) : detail.isError || !detail.data ? (
            <View style={glass.belowBarStyle}>
              <ErrorState
                message="공지를 다시 불러와 주세요."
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
                  refreshing={detail.isRefetching}
                  onRefresh={() => void detail.refetch()}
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
                      ? `${notice.createdLabel} · 수정됨`
                      : notice.createdLabel;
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
                      </Card>
                    );
                  })}
                </FadeInList>
              )}
            </PageScrollView>
          )}
        </BlurTargetView>
        <GlassTopBar
          title="공지"
          back
          onBack={() => router.back()}
          testID="group-notice-list-header"
          blurTarget={blurTarget}
          fadeProgress={glass.fadeProgress}
        />
      </View>
    </Screen>
  );
}

/** 공지 쓰기·수정 폼. 저장하면 목록으로 돌아간다. 삭제는 저장 버튼 아래 빨간 글자 버튼. */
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

  if (noticeId && detail.data && detail.data !== syncedDetail) {
    setSyncedDetail(detail.data);
    const notice = detail.data.notices.find(({ id }) => id === noticeId);
    if (notice) {
      setTitle(notice.title);
      setBody(notice.content);
    }
  }

  const isFilled = Boolean(title.trim() && body.trim());
  const isPending = createNotice.isPending || updateNotice.isPending;
  const onSubmit = () => {
    if (!isFilled || isPending) return;
    const onSuccess = () => router.back();
    if (noticeId) {
      updateNotice.mutate({ noticeId, title, content: body }, { onSuccess });
      return;
    }
    createNotice.mutate({ title, content: body }, { onSuccess });
  };
  const onConfirmDelete = () => {
    if (!noticeId) return;
    deleteNotice.mutate(noticeId, {
      onSuccess: () => {
        setShowDelete(false);
        router.back();
      },
      onError: () => setShowDelete(false),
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
            <Pressable
              accessible={false}
              onPress={Keyboard.dismiss}
              style={{ flexGrow: 1 }}
            >
              <InfoBox
                description="등록하면 소모임 화면 맨 위에 보여요. 멤버만 볼 수 있어요."
                style={styles.noticeBox}
              />

              <Section card label="제목" required hint={`${title.length}/30`}>
                <FormInput
                  style={styles.cardField}
                  testID="group-notice-title-input"
                  value={title}
                  onChangeText={setTitle}
                  placeholder="공지 제목 (최대 30자)"
                  maxLength={30}
                />
              </Section>

              <Section card label="내용" required hint={`${body.length}/500`}>
                <FormInput
                  testID="group-notice-content-input"
                  value={body}
                  onChangeText={setBody}
                  multiline
                  placeholder={
                    "공지 내용을 입력해주세요\n예) 이번 주 모임은 토요일 오후 2시, 교회 2층에서 해요."
                  }
                  maxLength={500}
                  textAlignVertical="top"
                  style={[styles.cardField, styles.textarea]}
                />
              </Section>

              {createNotice.isError ||
              updateNotice.isError ||
              deleteNotice.isError ? (
                <Text style={styles.error}>공지를 저장하지 못했어요.</Text>
              ) : null}
            </Pressable>
          </PageScrollView>
        </BlurTargetView>
        <GlassTopBar
          title={isEdit ? "공지 수정" : "공지 작성"}
          close
          onBack={() => router.back()}
          testID="group-notice-header"
          blurTarget={blurTarget}
          fadeProgress={glass.fadeProgress}
        />

        {isEdit ? (
          <FloatingBottomBar testID="group-notice-bottom-bar">
            <Button
              disabled={!isFilled}
              loading={isPending}
              onPress={onSubmit}
              testID="group-notice-submit"
            >
              저장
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

        {isEdit && detail.isPending ? (
          <ActivityIndicator
            color={theme.colors.primary}
            style={[styles.loading, glass.belowBarStyle]}
          />
        ) : null}

        <ConfirmDialog
          visible={showDelete}
          title="공지를 삭제할까요?"
          message="삭제한 공지는 되돌릴 수 없어요."
          confirmText="삭제"
          danger
          onCancel={() => setShowDelete(false)}
          onConfirm={onConfirmDelete}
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
  listLoading: {
    paddingTop: 80,
    alignItems: "center",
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
  error: {
    color: theme.colors.dangerText,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
    paddingHorizontal: 22,
    paddingBottom: 12,
  },
  loading: {
    position: "absolute",
    top: 14,
    right: 22,
  },
});
