import { BlurTargetView } from "expo-blur";
import { AppIcon } from "@/components/ui/app-icon";
import { Radio } from "@/components/ui/checkbox";
import { InfoBox } from "@/components/ui/info-box";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Alert,
  RefreshControl,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { FLOATING_BOTTOM_BAR_INSET } from "@/components/ui/floating-bottom-bar";
import { Screen } from "../../../src/components/layout/Screen";
import {
  GroupActionSheet,
  type GroupSheetAction,
} from "../../../src/components/group/GroupActionSheet";
import {
  AppText,
  Avatar,
  Button,
  Card,
  ConfirmDialog,
  Empty,
  ErrorState,
  FloatingBottomBar,
  ListSkeleton,
  MotionPressable,
  Toast,
  GlassTopBar,
  useGlassTopBarScroll,
  UnderlineTabs,
} from "../../../src/components/ui";
import { theme } from "../../../src/constants/theme";
import { communionApiErrorMessages } from "../../../src/constants/apiErrorMessages";
import {
  useGroupDetail,
  useGroupMembers,
  useKickGroupMember,
  useTransferGroupLeader,
  useUpdateGroupMemberStatus,
} from "../../../src/hooks/useGroups";
import { getApiErrorMessage } from "../../../src/lib/apiErrorMessage";
import type { GroupMemberDetail } from "../../../src/types/group";
import { PageScrollView } from "../../../src/components/ui/no-scroll-edge";
import { usePullRefresh } from "../../../src/hooks/usePullRefresh";
import { isQueryFailed } from "../../../src/lib/queryState";

const TOAST_MS = 2400;

export default function GroupMembersScreenRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string;
    groupId?: string;
    mode?: string;
    tab?: string;
  }>();
  const groupId = params.groupId ?? params.id ?? "1";
  const membersQuery = useGroupMembers(groupId);
  // 봉사는 멤버 대신 신청자라 부르고, 담당자 이관이 없다.
  const isService = useGroupDetail(groupId).data?.kind === "service";
  const kickMemberMutation = useKickGroupMember(groupId);
  const transferLeaderMutation = useTransferGroupLeader(groupId);
  const memberStatusMutation = useUpdateGroupMemberStatus(groupId);
  const [kickingMember, setKickingMember] = useState<GroupMemberDetail | null>(
    null,
  );
  const [selectedTransferMember, setSelectedTransferMember] =
    useState<GroupMemberDetail | null>(null);
  const [showTransferConfirm, setShowTransferConfirm] = useState(false);
  // 소모임장에게만 보이는 '멤버 | 가입 신청' 탭. 상세의 가입 신청 배너로 오면 신청 탭부터.
  const [tab, setTab] = useState<"members" | "requests">(
    params.tab === "requests" ? "requests" : "members",
  );
  // 멤버 줄을 누르면 여는 시트(이관·내보내기)의 대상
  const [sheetMember, setSheetMember] = useState<GroupMemberDetail | null>(
    null,
  );
  const [toastMessage, setToastMessage] = useState<string>();
  const transferTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blurTarget = useRef<View | null>(null);
  const pull = usePullRefresh(() => membersQuery.refetch());
  const glass = useGlassTopBarScroll();

  useEffect(() => {
    return () => {
      if (transferTimerRef.current) clearTimeout(transferTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(undefined), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const allMembers = membersQuery.data ?? [];
  // 승인 대기 신청은 소모임장에게만 오고, 멤버 목록과 따로 보인다
  const approvedMembers = allMembers.filter(
    (member) => member.status === "approved",
  );
  // 봉사는 담당자(개설자)를 빼고 신청자로 센다 — 상세의 신청자 수와 같게
  const members = isService
    ? approvedMembers.filter((member) => !member.isLeader)
    : approvedMembers;
  const pendingMembers = allMembers.filter(
    (member) => member.status === "pending",
  );
  const decide = (member: GroupMemberDetail, approve: boolean) => {
    if (memberStatusMutation.isPending) return;
    memberStatusMutation.mutate(
      {
        targetUserId: member.userId,
        status: approve ? "approved" : "rejected",
      },
      {
        onSuccess: () =>
          setToastMessage(
            approve
              ? `${member.userName}님의 가입을 승인했어요`
              : `${member.userName}님의 가입 신청을 반려했어요`,
          ),
        onError: (error) =>
          Alert.alert(
            approve ? "가입 승인 실패" : "가입 반려 실패",
            getApiErrorMessage(
              error,
              communionApiErrorMessages,
              approve
                ? "가입을 승인하지 못했어요. 다시 시도해주세요."
                : "가입 신청을 반려하지 못했어요. 다시 시도해주세요.",
            ),
          ),
      },
    );
  };
  // 소모임 상세의 "전체보기" 로 일반 멤버도 들어온다. 내보내기는 소모임장에게만 보인다.
  // 목록이 오기 전에는 주로 들어오는 소모임장 기준 제목("멤버 관리")을 둔다.
  const canManage =
    !membersQuery.data ||
    approvedMembers.some((member) => member.isMine && member.isLeader);
  const isTransfer = params.mode === "transfer";
  const transferTargetName = selectedTransferMember?.userName ?? null;
  const showTabs = canManage && !isTransfer && Boolean(membersQuery.data);
  const showRequests = showTabs && tab === "requests";
  const memberActions: GroupSheetAction[] = sheetMember
    ? [
        ...(isService
          ? []
          : [
              {
                key: "transfer",
                label: "소모임장으로 이관",
                icon: "person-outline",
                onPress: () => {
                  setSelectedTransferMember(sheetMember);
                  setShowTransferConfirm(true);
                },
              } satisfies GroupSheetAction,
            ]),
        {
          key: "kick",
          label: "내보내기",
          icon: "person-remove",
          danger: true,
          onPress: () => setKickingMember(sheetMember),
        },
      ]
    : [];

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        <BlurTargetView ref={blurTarget} style={styles.root}>
          <PageScrollView
            {...glass.scrollProps}
            contentContainerStyle={[
              styles.body,
              isTransfer ? styles.bodyWithBottomBar : null,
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
            {membersQuery.isPending ? (
              <ListSkeleton
                rows={5}
                thumbnail={false}
                testID="group-members-skeleton"
              />
            ) : isQueryFailed(membersQuery) ? (
              <ErrorState
                message="멤버 정보를 불러오지 못했어요. 다시 시도해주세요."
                error={membersQuery.error}
                onRetry={() => void membersQuery.refetch()}
              />
            ) : isTransfer ? (
              <>
                <InfoBox
                  tone="warning"
                  description="이관하면 일반 멤버로 바뀌고 소모임장 권한이 바로 사라져요."
                  style={styles.warningBox}
                />
                {members.map((member, index) => (
                  <MemberRow
                    key={member.userId}
                    member={member}
                    transfer
                    canManage={canManage}
                    selected={selectedTransferMember?.userId === member.userId}
                    last={index === members.length - 1}
                    onSelect={() => setSelectedTransferMember(member)}
                  />
                ))}
              </>
            ) : (
              <>
                {showTabs ? (
                  <UnderlineTabs
                    items={[
                      {
                        key: "members",
                        label: `${isService ? "신청자" : "멤버"} ${members.length}`,
                      },
                      {
                        key: "requests",
                        label: `${isService ? "승인 대기" : "가입 신청"} ${pendingMembers.length}`,
                      },
                    ]}
                    active={tab}
                    onChange={setTab}
                    testIDPrefix="group-members-tabs"
                  />
                ) : null}
                {showRequests ? (
                  <View style={styles.cardList} testID="group-pending-section">
                    {pendingMembers.length === 0 ? (
                      <Empty
                        size="section"
                        title={
                          isService
                            ? "승인을 기다리는 신청이 없어요"
                            : "기다리는 가입 신청이 없어요"
                        }
                        testID="group-pending-empty"
                      />
                    ) : (
                      pendingMembers.map((member) => (
                        <Card
                          key={member.userId}
                          variant="view"
                          testID={`member-request-${member.userId}`}
                        >
                          <MemberInfo member={member} requested />
                          <View style={styles.decisionRow}>
                            <View style={styles.decisionItem}>
                              <Button
                                variant="secondary"
                                accessibilityLabel={`${member.userName} 가입 반려`}
                                disabled={memberStatusMutation.isPending}
                                onPress={() => decide(member, false)}
                                testID={`member-reject-${member.userId}`}
                              >
                                반려
                              </Button>
                            </View>
                            <View style={styles.decisionItem}>
                              <Button
                                accessibilityLabel={`${member.userName} 가입 승인`}
                                disabled={memberStatusMutation.isPending}
                                onPress={() => decide(member, true)}
                                testID={`member-approve-${member.userId}`}
                              >
                                승인
                              </Button>
                            </View>
                          </View>
                        </Card>
                      ))
                    )}
                  </View>
                ) : (
                  <>
                    {showTabs ? null : (
                      <AppText
                        variant="caption"
                        weight="semibold"
                        tone="muted"
                        style={styles.total}
                      >
                        전체 {members.length}명
                      </AppText>
                    )}
                    <Card
                      variant="view"
                      style={[
                        styles.memberCard,
                        showTabs ? styles.memberCardTop : null,
                      ]}
                      testID="group-member-list"
                    >
                      {members.map((member, index) => (
                        <MemberRow
                          key={member.userId}
                          member={member}
                          transfer={false}
                          canManage={canManage}
                          selected={false}
                          last={index === members.length - 1}
                          onOpenActions={() => setSheetMember(member)}
                        />
                      ))}
                    </Card>
                  </>
                )}
              </>
            )}
          </PageScrollView>
        </BlurTargetView>
        <GlassTopBar
          title={
            isTransfer
              ? "소모임장 이관"
              : isService
                ? canManage
                  ? "신청자 관리"
                  : "신청자"
                : canManage
                  ? "멤버 관리"
                  : "멤버"
          }
          back
          onBack={() => router.back()}
          blurTarget={blurTarget}
          testID="group-members-top-bar"
        />

        {isTransfer && membersQuery.data ? (
          <FloatingBottomBar
            disabled={!transferTargetName}
            label="이관하기"
            onPress={() => setShowTransferConfirm(true)}
            testID="group-transfer-submit"
          />
        ) : null}

        <GroupActionSheet
          visible={Boolean(sheetMember)}
          title={sheetMember ? `${sheetMember.userName}님` : "멤버"}
          actions={memberActions}
          onClose={() => setSheetMember(null)}
          testID="group-member-sheet"
        />
        <ConfirmDialog
          visible={Boolean(kickingMember)}
          title={`${kickingMember?.userName ?? ""}님을 내보낼까요?`}
          message="내보낸 멤버는 다시 신청해야 들어올 수 있어요."
          confirmText="내보내기"
          danger
          onCancel={() => setKickingMember(null)}
          onConfirm={async () => {
            if (!kickingMember || kickMemberMutation.isPending) return;
            try {
              const name = kickingMember.userName;
              await kickMemberMutation.mutateAsync(kickingMember.userId);
              setKickingMember(null);
              setToastMessage(`${name}님을 내보냈어요`);
            } catch (error) {
              setKickingMember(null);
              Alert.alert(
                "내보내기 실패",
                getApiErrorMessage(
                  error,
                  communionApiErrorMessages,
                  "멤버를 내보내지 못했어요. 다시 시도해주세요.",
                ),
              );
            }
          }}
        />
        <ConfirmDialog
          visible={showTransferConfirm}
          title={`${transferTargetName ?? "멤버"}님께 소모임장을 이관할까요?`}
          message="이관하면 바로 일반 멤버로 바뀌고, 되돌릴 수 없어요."
          confirmText="이관"
          danger
          onCancel={() => setShowTransferConfirm(false)}
          onConfirm={() => {
            if (!selectedTransferMember || transferLeaderMutation.isPending) {
              return;
            }
            const target = selectedTransferMember;
            setShowTransferConfirm(false);
            void transferLeaderMutation
              .mutateAsync(target.userId)
              .then(() => {
                setToastMessage(`${target.userName}님께 소모임장을 넘겼어요`);
                transferTimerRef.current = setTimeout(() => {
                  try {
                    router.back?.();
                  } catch {
                    // 의도된 무시: 이관 안내 뒤 자동 뒤로가기. 이미 화면을 벗어났으면 할 일이 없다.
                  }
                }, 700);
              })
              .catch((error: unknown) => {
                Alert.alert(
                  "이관 실패",
                  getApiErrorMessage(
                    error,
                    communionApiErrorMessages,
                    "소모임장을 넘기지 못했어요. 다시 시도해주세요.",
                  ),
                );
              });
          }}
        />
        <Toast message={toastMessage} offset={28} />
      </View>
    </Screen>
  );
}

function MemberRow({
  member,
  transfer,
  canManage,
  selected,
  last,
  onSelect,
  onOpenActions,
}: {
  member: GroupMemberDetail;
  transfer: boolean;
  canManage: boolean;
  selected: boolean;
  last: boolean;
  onSelect?: () => void;
  /** 소모임장이 다른 멤버 줄을 누르면 이관·내보내기 시트를 연다. */
  onOpenActions?: () => void;
}) {
  const candidate = transfer && !member.isLeader;

  if (candidate && onSelect) {
    // 소모임장 이관 후보: 줄 전체가 작은 라디오(디자인 시스템 Checkbox radio).
    return (
      <Radio
        checked={selected}
        onChange={onSelect}
        accessibilityLabel={member.userName}
        testID={`member-transfer-${member.userId}`}
        style={[styles.radioRow, !last ? styles.rowBorder : null]}
        label={<MemberInfo member={member} />}
      />
    );
  }

  // 작은 내보내기 버튼 대신 줄 전체를 눌러 시트에서 고른다(잘못 누름 방지).
  if (!transfer && canManage && !member.isLeader && onOpenActions) {
    return (
      <MotionPressable
        accessibilityRole="button"
        accessibilityLabel={`${member.userName} 관리`}
        accessibilityHint="소모임장 이관이나 내보내기를 고를 수 있어요"
        onPress={onOpenActions}
        style={({ pressed }) => [
          !last ? styles.rowBorder : null,
          pressed ? styles.rowPressed : null,
        ]}
        testID={`member-row-${member.userId}`}
      >
        <MemberInfo
          member={member}
          trailing={
            <AppIcon
              name="chevron-right"
              size={20}
              color={theme.colors.borderStrong}
            />
          }
        />
      </MotionPressable>
    );
  }

  return (
    <MemberInfo
      member={member}
      style={[
        transfer ? styles.memberRow : null,
        !last ? styles.rowBorder : null,
        // 이관 화면의 현재 소모임장은 고를 수 없어 흐리게 둔다(opacity-disabled).
        transfer && member.isLeader ? styles.rowDisabled : null,
      ]}
    />
  );
}

/** 사람 한 줄: 아바타 40 · 이름 16/600 옆 작은 배지(나·소모임장) · 가입일 12 text-muted. */
function MemberInfo({
  member,
  trailing,
  requested = false,
  style,
}: {
  member: GroupMemberDetail;
  trailing?: ReactNode;
  /** 가입 신청 카드면 '신청', 멤버면 '가입'. */
  requested?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.person, style]}>
      <Avatar name={member.userName} size={40} seed={member.userName} />
      <View style={styles.personBody}>
        <View style={styles.nameLine}>
          <AppText
            variant="body"
            weight="semibold"
            numberOfLines={1}
            style={styles.name}
          >
            {member.userName}
          </AppText>
          {member.isMine ? (
            <View style={[styles.tag, styles.tagNeutral]}>
              <AppText
                variant="caption"
                weight="semibold"
                style={styles.tagTextNeutral}
              >
                나
              </AppText>
            </View>
          ) : null}
          {member.isLeader ? (
            <View style={[styles.tag, styles.tagLeader]}>
              <AppText variant="caption" weight="semibold" tone="brand">
                소모임장
              </AppText>
            </View>
          ) : null}
        </View>
        <AppText
          variant="caption"
          weight="regular"
          tone="muted"
          numberOfLines={1}
        >
          {member.joinedLabel} {requested ? "신청" : "가입"}
        </AppText>
      </View>
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  body: {
    paddingBottom: theme.spacing[6],
  },
  bodyWithBottomBar: {
    paddingBottom: FLOATING_BOTTOM_BAR_INSET,
  },
  warningBox: {
    marginHorizontal: theme.layout.screenX,
    marginTop: theme.spacing[1],
    marginBottom: theme.spacing[3],
  },
  total: {
    paddingHorizontal: theme.layout.screenX,
    paddingVertical: theme.spacing[2],
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  rowPressed: {
    backgroundColor: theme.colors.surfaceSubtle,
  },
  cardList: {
    marginHorizontal: theme.layout.screenX,
    marginTop: theme.spacing[4],
    gap: theme.spacing[3],
  },
  // 승인·반려는 카드 아래 반 칸씩 큰 버튼(높이 48·52)으로.
  decisionRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: theme.spacing[2],
    marginTop: theme.spacing[3],
  },
  decisionItem: {
    flex: 1,
  },
  // 멤버 목록을 보기 카드 하나에 담는다. 줄마다 위아래 12 라 카드 안쪽 위아래는 줄인다.
  memberCard: {
    marginHorizontal: theme.layout.screenX,
    paddingVertical: theme.spacing[1],
  },
  memberCardTop: {
    marginTop: theme.spacing[4],
  },
  rowDisabled: {
    opacity: theme.opacity.disabled,
  },
  radioRow: {
    paddingHorizontal: theme.layout.screenX,
  },
  memberRow: {
    marginHorizontal: theme.layout.screenX,
  },
  person: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
    paddingVertical: theme.spacing[3],
  },
  personBody: {
    flex: 1,
    minWidth: 0,
  },
  nameLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
  },
  name: {
    flexShrink: 1,
  },
  // 이름 옆 작은 배지: 모서리 8, 안쪽 0×8, 13/600.
  tag: {
    borderRadius: theme.radius.xs,
    paddingHorizontal: theme.spacing[2],
  },
  tagNeutral: {
    backgroundColor: theme.colors.surfaceSubtle,
  },
  tagLeader: {
    backgroundColor: theme.colors.primarySubtle,
  },
  tagTextNeutral: {
    color: theme.colors.neutral700,
  },
});
