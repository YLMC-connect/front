import { useTimedMessage } from "../../../src/hooks/useTimedMessage";
import { alertApiError } from "../../../src/lib/alertApiError";
import { ErrorText } from "@/components/ui/error-text";
import { BlurTargetView } from "expo-blur";
import { AppIcon } from "@/components/ui/app-icon";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { RefreshControl, View } from "react-native";
import {
  GroupInfoCard,
  GroupMembershipHint,
  GroupNoticeSection,
  GroupPeopleSection,
} from "../../../src/components/group/detail/GroupDetailParts";
import { styles } from "../../../src/components/group/detail/groupDetailStyles";
import { Screen } from "../../../src/components/layout/Screen";
import {
  GroupActionSheet,
  type GroupSheetAction,
} from "../../../src/components/group/GroupActionSheet";
import {
  AppText,
  Badge,
  Button,
  ConfirmDialog,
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
import { isQueryFailed } from "../../../src/lib/queryState";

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
  const [toastMessage, setToastMessage] = useTimedMessage();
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
  const openMembers = () => router.push(`${routeBase}/group/members?id=${id}`);
  const openNotices = () => router.push(`${routeBase}/group/notices?id=${id}`);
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
        alertApiError(
          "상태 변경 실패",
          error,
          communionApiErrorMessages,
          "모집 상태를 바꾸지 못했어요. 다시 시도해주세요.",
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

              <GroupNoticeSection
                group={group}
                onOpen={openNotices}
                onWrite={() =>
                  router.push(`${routeBase}/group/notices?id=${id}&mode=write`)
                }
              />

              {group.description ? (
                <AppText variant="body" style={styles.description}>
                  {group.description}
                </AppText>
              ) : null}

              <GroupInfoCard group={group} />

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

              <GroupPeopleSection group={group} onViewAll={openMembers} />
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
            <ErrorText style={styles.membershipError}>
              {membershipError}
            </ErrorText>
          ) : null}
          <GroupMembershipHint
            group={group}
            joinBlocked={joinBlockedLabel !== null}
          />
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
              alertApiError(
                "삭제 실패",
                error,
                communionApiErrorMessages,
                `${kindLabel}${isService ? "를" : "을"} 삭제하지 못했어요. 다시 시도해주세요.`,
              );
            }
          }}
        />
        <Toast message={toastMessage} offset={FLOATING_BOTTOM_BAR_INSET} />
      </View>
    </Screen>
  );
}
