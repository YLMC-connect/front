import { useScaleHeightForFont } from "@/lib/fontScale";
import { BlurTargetView } from "expo-blur";
import { AppIcon } from "@/components/ui/app-icon";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  useEffect,
  useState,
  type ComponentProps,
  type ReactNode,
  useRef,
} from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { Screen } from "../../../src/components/layout/Screen";
import {
  GroupActionSheet,
  type GroupSheetAction,
} from "../../../src/components/group/GroupActionSheet";
import {
  Avatar,
  AppText,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Empty,
  ErrorState,
  FLOATING_BOTTOM_BAR_INSET,
  FloatingBottomBar,
  MotionPressable,
  Skeleton,
  Toast,
  GlassTopBar,
  useGlassTopBarScroll,
} from "../../../src/components/ui";
import { communionApiErrorMessages } from "../../../src/constants/apiErrorMessages";
import { theme } from "../../../src/constants/theme";
import { getApiErrorMessage } from "../../../src/lib/apiErrorMessage";
import {
  groupCategoryName,
  groupStatusLabel,
  groupStatusTone,
} from "../../../src/services/groupMapper";
import {
  useCancelGroupApplication,
  useDeleteGroup,
  useGroupCategories,
  useGroupDetail,
  useJoinGroup,
  useLeaveGroup,
  useUpdateGroupStatus,
} from "../../../src/hooks/useGroups";
import { PageScrollView } from "../../../src/components/ui/no-scroll-edge";
import { useRouteBase } from "../../../src/lib/routeBase";
import { usePullRefresh } from "../../../src/hooks/usePullRefresh";
import { formatRelativeTime } from "../../../src/lib/relativeTime";
import { isQueryFailed } from "../../../src/lib/queryState";

/** 멤버 줄에 아바타를 몇 명까지 보이고 나머지는 "+N 더보기" 로 묶을지. */
const MEMBER_PREVIEW_LIMIT = 4;
const TOAST_MS = 2400;
/** 봉사 상세에서 담당자에게 미리 보일 신청자 수. 나머지는 전체보기. */
const APPLICANT_PREVIEW_LIMIT = 3;

export default function GroupDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const routeBase = useRouteBase();
  const id = params.id ?? "1";
  const detail = useGroupDetail(id);
  const categoriesQuery = useGroupCategories();
  const deleteGroupMutation = useDeleteGroup(id);
  const updateStatusMutation = useUpdateGroupStatus(id);
  const joinGroupMutation = useJoinGroup(id);
  const leaveGroupMutation = useLeaveGroup(id);
  const cancelApplicationMutation = useCancelGroupApplication(id);
  const [showManageSheet, setShowManageSheet] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showStatusConfirm, setShowStatusConfirm] = useState(false);
  /** 확인 창을 열 때 정한 바꿀 상태. 저장하면 지금 상태가 먼저 뒤집혀, 닫히는 창의 문구가 반대로 보인다. */
  const [statusTarget, setStatusTarget] = useState<"open" | "closed">("closed");
  const [showCancelApplyConfirm, setShowCancelApplyConfirm] = useState(false);
  const [showJoinConfirm, setShowJoinConfirm] = useState(false);
  const [toastMessage, setToastMessage] = useState<string>();
  // 성공 알림은 잠깐 보이고 지운다
  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(undefined), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toastMessage]);
  const blurTarget = useRef<View | null>(null);
  const pull = usePullRefresh(() => detail.refetch());
  const glass = useGlassTopBarScroll();
  const membershipBusy =
    joinGroupMutation.isPending ||
    leaveGroupMutation.isPending ||
    cancelApplicationMutation.isPending;
  // 봉사는 일회성이라 가입·멤버 대신 신청·신청자로 부른다
  const serviceKind = detail.data?.kind === "service";
  // 참여·탈퇴·신청 취소 중 마지막으로 실패한 것만 보인다. 서버 문구 대신 코드별 앱 문구를 쓴다
  const membershipError = joinGroupMutation.isError
    ? getApiErrorMessage(
        joinGroupMutation.error,
        communionApiErrorMessages,
        serviceKind
          ? "봉사를 신청하지 못했어요."
          : "소모임에 참여하지 못했어요.",
      )
    : leaveGroupMutation.isError
      ? getApiErrorMessage(
          leaveGroupMutation.error,
          communionApiErrorMessages,
          serviceKind
            ? "봉사 신청을 취소하지 못했어요."
            : "소모임에서 나가지 못했어요.",
        )
      : cancelApplicationMutation.isError
        ? getApiErrorMessage(
            cancelApplicationMutation.error,
            communionApiErrorMessages,
            serviceKind
              ? "신청을 취소하지 못했어요."
              : "가입 신청을 취소하지 못했어요.",
          )
        : null;
  // 새 동작을 시작하면 앞서 실패한 다른 동작의 문구를 지운다
  const resetMembershipErrors = () => {
    joinGroupMutation.reset();
    leaveGroupMutation.reset();
    cancelApplicationMutation.reset();
  };
  if (detail.isPending) {
    return (
      <Screen scroll={false} padded={false} applyTopInset={false}>
        <View style={[styles.loading, glass.belowBarStyle]}>
          <View style={styles.loadingBody}>
            <Skeleton width="70%" height={26} />
            <Skeleton width="100%" height={76} />
          </View>
        </View>
        <GlassTopBar
          title="소모임"
          back
          onBack={() => router.back()}
          testID="group-detail-top-bar"
        />
      </Screen>
    );
  }

  if (isQueryFailed(detail) || !detail.data) {
    return (
      <Screen scroll={false} padded={false} applyTopInset={false}>
        <View style={[styles.loading, glass.belowBarStyle]}>
          <ErrorState
            message="소모임을 불러오지 못했어요. 다시 시도해주세요."
            onRetry={() => detail.refetch()}
          />
        </View>
        <GlassTopBar
          title="소모임"
          back
          onBack={() => router.back()}
          testID="group-detail-top-bar"
        />
      </Screen>
    );
  }

  const group = detail.data;
  const isService = group.kind === "service";
  const kindLabel = isService ? "봉사" : "소모임";
  const isLeader = group.isLeader;
  const isMember = group.isJoined && !group.isLeader;
  const isNonMember = !group.isJoined;
  // 내 가입 신청 상태는 서버(myMemberStatus)가 알려 준다. 화면을 다시 열어도 유지된다
  const isApplicationPending = group.myApplicationStatus === "pending";
  const isApplicationRejected = group.myApplicationStatus === "rejected";
  const isClosed = group.status === "closed";
  // 승인대기·반려 모임은 참여와 모집 상태 변경을 막는다
  const isApproved = group.status === "open" || group.status === "closed";
  const joinBlockedLabel =
    group.status === "pending"
      ? "승인 대기 중인 모임이에요"
      : group.status === "rejected"
        ? "반려된 모임이에요"
        : isClosed
          ? "모집이 마감됐어요"
          : null;
  const joinLabel =
    joinBlockedLabel ??
    (isApplicationRejected
      ? "다시 신청하기"
      : isService
        ? "봉사 신청하기"
        : group.requiresApproval
          ? "가입 신청하기"
          : "참여 신청하기");
  const current = group.currentMembers;
  const remainingSeats = Math.max(group.maxMembers - current, 0);
  const leaderName = group.leaderName;
  const visibleMembers =
    group.members.length > MEMBER_PREVIEW_LIMIT + 1
      ? group.members.slice(0, MEMBER_PREVIEW_LIMIT)
      : group.members;
  const hiddenMemberCount = group.members.length - visibleMembers.length;
  // 봉사 신청자: 담당자(개설한 사람) 자신은 빼고 신청한 사람만.
  const applicantNames = group.members.filter((name) => name !== leaderName);
  const openMembers = () => router.push(`${routeBase}/group/members?id=${id}`);
  const openNotices = () => router.push(`${routeBase}/group/notices?id=${id}`);
  const latestNotice = group.notices[0];
  // 가입 승인을 받는 모임이면 가입 버튼 바로 위에 결과를 미리 알려 준다
  const showApprovalHint =
    isNonMember &&
    group.requiresApproval &&
    !isApplicationPending &&
    !isApplicationRejected &&
    !joinBlockedLabel;
  // 소모임장 동작은 '소모임 관리' 시트 하나로 묶는다. 삭제는 맨 아래 빨간색.
  // 봉사는 한 번 모이고 끝나 공지·소모임장 이관이 없다. 신청자 명단만 관리한다.
  const manageActions: GroupSheetAction[] = [
    {
      key: "edit",
      label: `${kindLabel} 수정`,
      icon: "edit",
      onPress: () =>
        router.push(
          isService
            ? `/modal/volunteer-new?id=${id}`
            : `/modal/group-new?id=${id}`,
        ),
    },
    ...(isService
      ? []
      : [
          {
            key: "notices",
            label: "공지 관리",
            icon: "campaign",
            onPress: openNotices,
          } satisfies GroupSheetAction,
        ]),
    {
      key: "members",
      label: isService ? "신청자 관리" : "멤버 관리",
      icon: "groups",
      onPress: openMembers,
    },
    ...(isApproved
      ? [
          {
            key: "status",
            label: isClosed ? "다시 모집하기" : "모집 마감하기",
            icon: "sync-alt",
            onPress: () => {
              setStatusTarget(isClosed ? "open" : "closed");
              setShowStatusConfirm(true);
            },
          } satisfies GroupSheetAction,
        ]
      : []),
    ...(isService
      ? []
      : [
          {
            key: "transfer",
            label: "소모임장 이관",
            icon: "person-outline",
            onPress: () =>
              router.push(`${routeBase}/group/members?id=${id}&mode=transfer`),
          } satisfies GroupSheetAction,
        ]),
    {
      key: "delete",
      label: `${kindLabel} 삭제`,
      icon: "delete-outline",
      danger: true,
      onPress: () => setShowDeleteConfirm(true),
    },
  ];
  const singleManageAction =
    manageActions.length === 1 ? manageActions[0] : undefined;
  const onConfirmStatus = () => {
    if (updateStatusMutation.isPending) return;
    updateStatusMutation.mutate(statusTarget, {
      onSuccess: () => {
        setShowStatusConfirm(false);
        setToastMessage(
          statusTarget === "open" ? "다시 모집해요" : "모집을 마감했어요",
        );
      },
      onError: (error) => {
        setShowStatusConfirm(false);
        Alert.alert(
          "상태 변경 실패",
          getApiErrorMessage(
            error,
            communionApiErrorMessages,
            "모집 상태를 바꾸지 못했어요. 다시 시도해주세요.",
          ),
        );
      },
    });
  };

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        <BlurTargetView ref={blurTarget} style={styles.root}>
          <PageScrollView
            {...glass.scrollProps}
            contentContainerStyle={[
              styles.body,
              styles.bodyWithBottomBar,
              glass.contentStyle,
            ]}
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
            <View style={styles.sheet} testID="group-detail-sheet">
              <View style={styles.header}>
                <View style={styles.chips}>
                  {/* 상태 배지는 보기만 한다. 모집 마감은 관리 시트에서 확인하고 바꾼다. */}
                  <Badge tone={groupStatusTone(group.status)}>
                    {groupStatusLabel(group.status)}
                  </Badge>
                  {isService ? null : (
                    <Badge tone="info">
                      {groupCategoryName(group.category, categoriesQuery.data)}
                    </Badge>
                  )}
                </View>

                <AppText variant="title">{group.name}</AppText>
              </View>

              {/* 가입한 분이 가장 자주 볼 최근 공지를 이름 바로 아래에 둔다 */}
              {group.isJoined && !isService ? (
                latestNotice ? (
                  <Card
                    variant="accent"
                    chevron
                    onPress={openNotices}
                    accessibilityLabel={`최근 공지 ${latestNotice.title}, ${formatRelativeTime(latestNotice.createdAt)}. 공지 전체보기`}
                    style={styles.noticeCard}
                    testID="group-recent-notice"
                  >
                    <AppText variant="caption" tone="muted">
                      최근 공지 · {formatRelativeTime(latestNotice.createdAt)}
                      {latestNotice.isEdited ? " · 수정됨" : ""}
                    </AppText>
                    <AppText
                      variant="body"
                      weight="semibold"
                      numberOfLines={1}
                      style={styles.noticeTitle}
                    >
                      {latestNotice.title}
                    </AppText>
                    {latestNotice.preview ? (
                      <AppText variant="label" tone="muted" numberOfLines={2}>
                        {latestNotice.preview}
                      </AppText>
                    ) : null}
                  </Card>
                ) : (
                  <Empty
                    size="section"
                    title="아직 공지가 없어요"
                    actionLabel={isLeader ? "공지 쓰기" : undefined}
                    onAction={
                      isLeader
                        ? () =>
                            router.push(
                              `${routeBase}/group/notices?id=${id}&mode=write`,
                            )
                        : undefined
                    }
                    style={styles.noticeCard}
                    testID="group-notice-empty"
                  />
                )
              ) : null}

              {group.description ? (
                <AppText variant="body" style={styles.description}>
                  {group.description}
                </AppText>
              ) : null}

              <Card
                variant="view"
                style={styles.infoCard}
                testID="group-detail-info"
              >
                <InfoLine
                  icon="star"
                  label={isService ? "담당자" : "소모임장"}
                  first
                >
                  <Avatar name={leaderName} size={24} />
                  <AppText variant="label" weight="semibold">
                    {leaderName}
                  </AppText>
                </InfoLine>
                {isService ? (
                  // 봉사는 담당자(개설자)를 빼고 센다: 신청한 사람 / 필요한 인원.
                  <InfoLine icon="groups" label="모집">
                    <AppText
                      variant="label"
                      weight="semibold"
                      testID="volunteer-detail-seats"
                    >
                      신청{" "}
                      <AppText variant="label" weight="semibold" tone="brand">
                        {Math.max(current - 1, 0)}
                      </AppText>{" "}
                      / 필요 {Math.max(group.maxMembers - 1, 0)}명
                      {isClosed
                        ? null
                        : remainingSeats > 0
                          ? ` · ${remainingSeats}자리 남음`
                          : " · 자리가 없어요"}
                    </AppText>
                  </InfoLine>
                ) : (
                  <InfoLine icon="groups" label="인원">
                    <AppText variant="label" weight="semibold">
                      <AppText variant="label" weight="semibold" tone="brand">
                        {current}
                      </AppText>{" "}
                      / {group.maxMembers}명
                    </AppText>
                  </InfoLine>
                )}
                {group.schedule ? (
                  <InfoLine
                    icon="schedule"
                    label={isService ? "날짜·시간" : "일정"}
                  >
                    <AppText variant="label" weight="semibold">
                      {group.schedule}
                    </AppText>
                  </InfoLine>
                ) : null}
                {group.location ? (
                  <InfoLine icon="place" label="장소">
                    <AppText variant="label" weight="semibold">
                      {group.location}
                    </AppText>
                  </InfoLine>
                ) : null}
              </Card>

              {isLeader && group.pendingMembers.length > 0 ? (
                <MotionPressable
                  accessibilityRole="button"
                  accessibilityLabel={`${isService ? "" : "가입 "}신청 ${group.pendingMembers.length}명 확인하기`}
                  onPress={() =>
                    router.push(
                      `${routeBase}/group/members?id=${id}&tab=requests`,
                    )
                  }
                  style={styles.pendingBanner}
                  testID="group-pending-members"
                >
                  <Badge tone="warning">{`${isService ? "" : "가입 "}신청 ${group.pendingMembers.length}명`}</Badge>
                  <AppText
                    variant="label"
                    weight="regular"
                    style={styles.pendingBannerText}
                  >
                    승인을 기다리고 있어요
                  </AppText>
                  <AppIcon
                    name="chevron-right"
                    size={18}
                    color={theme.colors.textMuted}
                  />
                </MotionPressable>
              ) : null}

              {isService ? (
                // 봉사 신청자 명단은 담당자만 본다. 신청한 성도에게는 다른 신청자를 보이지 않는다.
                isLeader ? (
                  <>
                    <SectionTitle
                      title="신청자"
                      count={applicantNames.length}
                      onViewAll={openMembers}
                      testID="volunteer-applicants-section"
                    />
                    {applicantNames.length === 0 ? (
                      <AppText
                        variant="label"
                        tone="muted"
                        style={styles.applicantEmpty}
                      >
                        아직 신청한 사람이 없어요.
                      </AppText>
                    ) : (
                      applicantNames
                        .slice(0, APPLICANT_PREVIEW_LIMIT)
                        .map((name) => (
                          <View key={name} style={styles.applicantRow}>
                            <Avatar name={name} size={32} />
                            <AppText variant="label" weight="semibold">
                              {name}
                            </AppText>
                          </View>
                        ))
                    )}
                  </>
                ) : null
              ) : (
                <>
                  <SectionTitle
                    title="멤버"
                    count={group.members.length}
                    onViewAll={openMembers}
                    testID="group-members-section"
                  />
                  <View style={styles.memberRail}>
                    {visibleMembers.map((name) => (
                      <View key={name} style={styles.memberItem}>
                        <Avatar name={name} size={44} />
                        <AppText
                          variant="caption"
                          tone="muted"
                          weight="semibold"
                          numberOfLines={1}
                          style={styles.memberName}
                        >
                          {name}
                        </AppText>
                      </View>
                    ))}
                    {hiddenMemberCount > 0 ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`멤버 ${hiddenMemberCount}명 더보기`}
                        onPress={openMembers}
                        style={styles.memberItem}
                        testID="group-members-more"
                      >
                        <View style={styles.moreAvatar}>
                          <AppText
                            variant="caption"
                            tone="muted"
                            weight="semibold"
                          >
                            +{hiddenMemberCount}
                          </AppText>
                        </View>
                        <AppText
                          variant="caption"
                          tone="muted"
                          weight="regular"
                        >
                          더보기
                        </AppText>
                      </Pressable>
                    ) : null}
                  </View>
                </>
              )}
            </View>
          </PageScrollView>
        </BlurTargetView>
        {/* 동행에는 사진이 없다(서버에 이미지 필드 없음). 대표 사진 자리 없이 일반 상단 바로 둔다. */}
        <GlassTopBar
          title={kindLabel}
          back
          onBack={() => router.back()}
          blurTarget={blurTarget}
          testID="group-detail-top-bar"
        />

        <FloatingBottomBar testID="group-detail-bottom-bar">
          {membershipError ? (
            <AppText
              variant="label"
              tone="danger"
              accessibilityRole="alert"
              style={styles.membershipError}
            >
              {membershipError}
            </AppText>
          ) : null}
          {showApprovalHint ? (
            <AppText
              variant="label"
              tone="muted"
              style={styles.membershipHint}
              testID="group-approval-hint"
            >
              {isService
                ? "담당자가 승인하면 신청이 확정돼요."
                : "소모임장이 승인하면 참여돼요."}
            </AppText>
          ) : isService && isMember ? (
            <AppText
              variant="label"
              tone="muted"
              style={styles.membershipHint}
              testID="volunteer-applied-hint"
            >
              신청했어요. 당일에 만나요!
            </AppText>
          ) : isApplicationPending ? (
            <AppText variant="label" tone="muted" style={styles.membershipHint}>
              {isService
                ? "신청을 보냈어요. 담당자가 승인하면 확정돼요."
                : "가입 신청을 보냈어요. 소모임장이 승인하면 참여돼요."}
            </AppText>
          ) : isApplicationRejected && !joinBlockedLabel ? (
            <AppText variant="label" tone="muted" style={styles.membershipHint}>
              {isService
                ? "지난 신청이 반려됐어요. 다시 신청할 수 있어요."
                : "지난 가입 신청이 반려됐어요. 다시 신청할 수 있어요."}
            </AppText>
          ) : null}
          {isLeader && singleManageAction ? (
            // 관리 동작이 하나뿐이면 시트 없이 그 동작 버튼 하나만 둔다
            <Button
              testID="group-manage-button"
              variant={singleManageAction.danger ? "danger" : "secondary"}
              onPress={singleManageAction.onPress}
            >
              {singleManageAction.label}
            </Button>
          ) : isLeader ? (
            <Button
              testID="group-manage-button"
              variant="secondary"
              onPress={() => setShowManageSheet(true)}
            >
              {`${kindLabel} 관리`}
            </Button>
          ) : isMember ? (
            <Button
              testID="group-leave-button"
              variant="secondary"
              accessibilityLabel={isService ? "신청 취소" : "소모임 나가기"}
              disabled={membershipBusy}
              onPress={() => setShowLeaveConfirm(true)}
            >
              {isService ? "신청 취소" : "소모임 나가기"}
            </Button>
          ) : isApplicationPending ? (
            <Button
              testID="group-cancel-application-button"
              variant="secondary"
              accessibilityLabel={isService ? "신청 취소" : "가입 신청 취소"}
              loading={membershipBusy}
              onPress={() => setShowCancelApplyConfirm(true)}
            >
              {isService ? "신청 취소" : "가입 신청 취소"}
            </Button>
          ) : (
            <Button
              testID="group-join-button"
              size="lg"
              accessibilityLabel={joinLabel}
              disabled={joinBlockedLabel !== null}
              loading={membershipBusy}
              onPress={() => {
                if (joinBlockedLabel) return;
                setShowJoinConfirm(true);
              }}
            >
              {joinLabel}
            </Button>
          )}
        </FloatingBottomBar>
        <GroupActionSheet
          visible={showManageSheet}
          title={`${kindLabel} 관리`}
          actions={manageActions}
          onClose={() => setShowManageSheet(false)}
          testID="group-manage-sheet"
        />
        <ConfirmDialog
          visible={showJoinConfirm}
          title={
            isService
              ? "봉사를 신청할까요?"
              : group.requiresApproval
                ? "가입 신청할까요?"
                : "소모임에 참여할까요?"
          }
          message={
            isService
              ? group.requiresApproval
                ? "담당자가 승인하면 신청이 확정돼요."
                : "바로 신청돼요."
              : group.requiresApproval
                ? "소모임장이 승인하면 참여돼요."
                : "바로 소모임 멤버가 돼요."
          }
          confirmText={isService || group.requiresApproval ? "신청" : "참여"}
          onCancel={() => setShowJoinConfirm(false)}
          onConfirm={() => {
            setShowJoinConfirm(false);
            if (joinGroupMutation.isPending) return;
            resetMembershipErrors();
            joinGroupMutation.mutate(undefined, {
              onSuccess: (next) => {
                // 승인이 필요한 모임은 신청만 되고 아직 멤버가 아니다
                if (next.requiresApproval && !next.isJoined) {
                  setToastMessage(
                    isService ? "신청을 보냈어요" : "가입 신청했어요",
                  );
                } else {
                  setToastMessage(
                    isService ? "봉사를 신청했어요" : "소모임에 가입했어요",
                  );
                }
              },
            });
          }}
        />
        <ConfirmDialog
          visible={showLeaveConfirm}
          loading={leaveGroupMutation.isPending}
          title={isService ? "봉사 신청을 취소할까요?" : "소모임에서 나갈까요?"}
          message={
            isService
              ? "자리가 남아 있으면 다시 신청할 수 있어요."
              : "나가면 모임 글을 볼 수 없어요."
          }
          confirmText={isService ? "신청 취소" : "나가기"}
          cancelText={isService ? "닫기" : undefined}
          danger
          onCancel={() => setShowLeaveConfirm(false)}
          onConfirm={() => {
            if (leaveGroupMutation.isPending) return;
            resetMembershipErrors();
            leaveGroupMutation.mutate(undefined, {
              onSuccess: () =>
                setToastMessage(
                  isService ? "봉사 신청을 취소했어요" : "소모임에서 나왔어요",
                ),
              onSettled: () => setShowLeaveConfirm(false),
            });
          }}
        />
        <ConfirmDialog
          visible={showCancelApplyConfirm}
          loading={cancelApplicationMutation.isPending}
          title={isService ? "신청을 취소할까요?" : "가입 신청을 취소할까요?"}
          message="취소한 뒤에도 다시 신청할 수 있어요."
          confirmText="신청 취소"
          cancelText="닫기"
          danger
          onCancel={() => setShowCancelApplyConfirm(false)}
          onConfirm={() => {
            if (cancelApplicationMutation.isPending) return;
            resetMembershipErrors();
            cancelApplicationMutation.mutate(undefined, {
              onSuccess: () =>
                setToastMessage(
                  isService ? "신청을 취소했어요" : "가입 신청을 취소했어요",
                ),
              onSettled: () => setShowCancelApplyConfirm(false),
            });
          }}
        />
        <ConfirmDialog
          visible={showStatusConfirm}
          loading={updateStatusMutation.isPending}
          title={
            statusTarget === "open" ? "다시 모집할까요?" : "모집을 마감할까요?"
          }
          message={
            statusTarget === "open"
              ? "다시 신청을 받을 수 있어요."
              : "마감하면 새로 신청할 수 없어요. 언제든 다시 모집할 수 있어요."
          }
          confirmText={statusTarget === "open" ? "다시 모집" : "마감"}
          onCancel={() => setShowStatusConfirm(false)}
          onConfirm={onConfirmStatus}
        />
        <ConfirmDialog
          visible={showDeleteConfirm}
          loading={deleteGroupMutation.isPending}
          title={`${kindLabel}${isService ? "를" : "을"} 삭제할까요?`}
          message={`삭제한 ${kindLabel}${isService ? "는" : "은"} 되돌릴 수 없어요.`}
          confirmText="삭제"
          danger
          onCancel={() => setShowDeleteConfirm(false)}
          onConfirm={async () => {
            if (deleteGroupMutation.isPending) return;
            try {
              await deleteGroupMutation.mutateAsync();
              setShowDeleteConfirm(false);
              if (routeBase) router.back();
              else router.replace("/(tabs)/group");
            } catch (error) {
              setShowDeleteConfirm(false);
              Alert.alert(
                "삭제 실패",
                getApiErrorMessage(
                  error,
                  communionApiErrorMessages,
                  `${kindLabel}${isService ? "를" : "을"} 삭제하지 못했어요. 다시 시도해주세요.`,
                ),
              );
            }
          }}
        />
        <Toast message={toastMessage} offset={FLOATING_BOTTOM_BAR_INSET} />
      </View>
    </Screen>
  );
}

/** 섹션 머리: 제목 16/700(+ primary-strong 숫자) · 오른쪽 전체보기는 글자 버튼(파랑 15 + ›). */
function SectionTitle({
  title,
  count,
  onViewAll,
  testID,
}: {
  title: string;
  count?: number;
  onViewAll?: () => void;
  testID?: string;
}) {
  return (
    <View style={styles.sectionTitleWrap} testID={testID}>
      <AppText variant="body" weight="bold" style={styles.sectionTitle}>
        {title}
        {count !== undefined ? (
          <AppText variant="body" weight="bold" tone="brand">
            {" "}
            {count}
          </AppText>
        ) : null}
      </AppText>
      {onViewAll ? (
        <View style={styles.viewAll}>
          <Button
            variant="text"
            accessibilityLabel={`${title} 전체보기`}
            onPress={onViewAll}
            testID={testID ? `${testID}-view-all` : undefined}
          >
            전체보기
          </Button>
        </View>
      ) : null}
    </View>
  );
}

/**
 * 정보 줄(디자인 시스템 PlaceCard 모양). 공통 PlaceCard 는 값이 글자만이라
 * 소모임장 아바타·인원 숫자 강조를 담으려고 값 자리를 children 으로 받는다.
 */
function InfoLine({
  icon,
  label,
  first = false,
  children,
}: {
  icon: ComponentProps<typeof AppIcon>["name"];
  label: string;
  first?: boolean;
  children: ReactNode;
}) {
  const scaleForFont = useScaleHeightForFont();
  return (
    <View
      accessible
      style={[styles.infoRow, first ? styles.infoRowFirst : null]}
    >
      <AppIcon name={icon} size={18} color={theme.colors.textMuted} />
      <AppText
        variant="label"
        tone="muted"
        style={{ width: scaleForFont(INFO_LABEL_WIDTH) }}
      >
        {label}
      </AppText>
      <View style={styles.infoValueWrap}>{children}</View>
    </View>
  );
}

/** 항목 이름 칸. 글씨가 커지면 함께 넓혀 "소모임/장"처럼 쪼개지지 않게 한다. */
const INFO_LABEL_WIDTH = 64;

const styles = StyleSheet.create({
  root: { flex: 1 },
  pendingBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    minHeight: theme.layout.touchTarget,
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[3],
    marginHorizontal: theme.layout.screenX,
    marginTop: theme.spacing[4],
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.warningSubtle,
  },
  pendingBannerText: {
    flex: 1,
    color: theme.colors.warningText,
  },
  loading: {
    flex: 1,
  },
  loadingBody: {
    padding: theme.layout.screenX,
    gap: theme.layout.listGap,
  },
  body: {
    paddingBottom: theme.spacing[6],
  },
  bodyWithBottomBar: {
    paddingBottom: FLOATING_BOTTOM_BAR_INSET,
  },
  membershipHint: {
    marginBottom: theme.spacing[2],
    textAlign: "center",
  },
  membershipError: {
    marginBottom: theme.spacing[2],
    textAlign: "center",
  },
  sheet: {
    flexGrow: 1,
    paddingTop: theme.spacing[2],
    paddingBottom: theme.spacing[4],
  },
  header: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[4],
    paddingBottom: theme.spacing[4],
  },
  chips: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    marginBottom: theme.spacing[3],
  },
  description: {
    marginHorizontal: theme.layout.screenX,
    marginBottom: theme.spacing[4],
  },
  noticeCard: {
    marginHorizontal: theme.layout.screenX,
    marginBottom: theme.spacing[4],
  },
  noticeTitle: {
    marginTop: theme.spacing[1],
  },
  // 정보 줄을 보기 카드 하나에 담는다. 줄마다 위아래 12 라 카드 안쪽 위아래는 줄인다.
  infoCard: {
    marginHorizontal: theme.layout.screenX,
    paddingVertical: theme.spacing[1],
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    paddingVertical: theme.spacing[3],
    borderTopWidth: 1,
    borderTopColor: theme.colors.surfaceSubtle,
  },
  infoRowFirst: {
    borderTopWidth: 0,
  },
  infoValueWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
  },
  sectionTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[6],
    paddingBottom: theme.spacing[3],
  },
  sectionTitle: {
    flex: 1,
  },
  /** 글자 버튼 누름 영역(44)이 섹션 머리 높이를 늘리지 않고, › 가 화면 여백에 맞게. */
  viewAll: {
    marginVertical: -theme.spacing[2],
    marginRight: -theme.spacing[2],
  },
  applicantRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
    paddingHorizontal: theme.layout.screenX,
    paddingVertical: theme.spacing[2],
  },
  applicantEmpty: {
    paddingHorizontal: theme.layout.screenX,
  },
  memberRail: {
    flexDirection: "row",
    gap: theme.spacing[3],
    paddingHorizontal: theme.layout.screenX,
  },
  memberItem: {
    width: 56,
    alignItems: "center",
    gap: theme.spacing[2],
  },
  memberName: {
    maxWidth: 56,
    textAlign: "center",
  },
  moreAvatar: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surfaceSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
});
