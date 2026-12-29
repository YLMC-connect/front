import { alertApiError } from "../../lib/alertApiError";
import { router } from "expo-router";
import { prayerApiErrorMessages } from "../../constants/apiErrorMessages";
import { useState } from "react";
import { View } from "react-native";
import type {
  PrayerOpenRoom,
  PrayerOverview,
  PrayerOverviewRoom,
} from "../../types/prayer";
import {
  useCancelPrayerApplication,
  usePrayerOpenCohorts,
  usePrayerOverview,
} from "../../hooks/usePrayers";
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
  SectionHeader,
} from "../ui";
import { ProgressBar } from "../ui/progress-bar";
import { OverviewLoading, PrayerDayBadge } from "./FaithParts";
import {
  periodLabels,
  requestStatusLabels,
  requestStatusTones,
  weekdayLabels,
} from "./faithLabels";
import { styles } from "./faithSectionsStyles";
import { isQueryFailed, isQueryOffline } from "../../lib/queryState";

/**
 * 기도 탭 세그먼트. 서버 목록 기준으로 나눈다.
 * - mine: 참여 중인 기도방(`cohorts/my`) + 내 기도제목(`topics/my`)
 * - apply: 승인 대기 신청(`applications/my` PENDING) + 신청 가능한 기도방(`cohorts/open`)
 */
export type PrayerSegment = "mine" | "apply";

export const prayerSegments: readonly { key: PrayerSegment; label: string }[] =
  [
    { key: "mine", label: "내 기도" },
    { key: "apply", label: "기도방 신청" },
  ];

function roomTitle(
  room: { title?: string } & Pick<PrayerOpenRoom, "weekday" | "period">,
) {
  return (
    room.title ||
    `${weekdayLabels[room.weekday].long} ${periodLabels[room.period]} 기도방`
  );
}

function roomRate(room: PrayerOverviewRoom) {
  return (
    room.participationRate ??
    (room.completedCount && room.memberCount
      ? Math.round((room.completedCount / room.memberCount) * 100)
      : 0)
  );
}

export function PrayerContent({
  segment,
  onChangeSegment,
}: {
  segment: PrayerSegment;
  onChangeSegment: (next: PrayerSegment) => void;
}) {
  const overview = usePrayerOverview();
  const { data, isPending, refetch } = overview;

  const offline = isQueryOffline(overview);
  if (isPending && !offline) return <OverviewLoading />;
  if (offline || isQueryFailed(overview) || !data) {
    return (
      <ErrorState
        message="기도 정보를 불러오지 못했어요. 다시 시도해주세요."
        onRetry={() => refetch()}
      />
    );
  }

  return segment === "apply" ? (
    <PrayerApplySegment overview={data} />
  ) : (
    <PrayerMineSegment
      overview={data}
      onOpenApply={() => onChangeSegment("apply")}
      onRetry={() => void refetch()}
    />
  );
}

function PrayerMineSegment({
  overview,
  onOpenApply,
  onRetry,
}: {
  overview: PrayerOverview;
  onOpenApply: () => void;
  onRetry: () => void;
}) {
  const joinedRooms = overview.rooms.filter((room) => room.status === "joined");
  const hasPending = overview.rooms.some((room) => room.status === "pending");
  const [firstRoom, ...otherRooms] = joinedRooms;

  return (
    <FadeInList style={styles.contentFill}>
      <View style={styles.section}>
        {/* 지난 기도방까지 보는 활동 이력. 내 정보에서 빼고 여기서 연다. */}
        <SectionHeader
          title="내 기도방"
          onViewAll={() => router.push("/mypage/prayer-history")}
          style={styles.sectionHeader}
          testID="prayer-rooms-section-header"
        />
        <View style={styles.stack}>
          {firstRoom ? (
            <>
              <FocusRoomCard room={firstRoom} />
              {otherRooms.map((room) => (
                <Card
                  key={room.id}
                  onPress={() => router.push(`/prayer/${room.id}`)}
                  accessibilityLabel={`${roomTitle(room)} 보기`}
                  testID={`prayer-room-${room.id}`}
                >
                  <View style={styles.roomCardMain}>
                    <PrayerDayBadge
                      weekday={room.weekday}
                      period={room.period}
                    />
                    <View style={styles.cardText}>
                      <AppText variant="body" weight="semibold">
                        {roomTitle(room)}
                      </AppText>
                      <AppText
                        variant="caption"
                        tone="muted"
                        style={styles.mutedText}
                      >
                        {`이번 주 완료 ${room.completedCount ?? 0}명 / ${room.memberCount}명 · 참여율 ${roomRate(room)}%`}
                      </AppText>
                    </View>
                  </View>
                </Card>
              ))}
            </>
          ) : overview.roomsFailed ? (
            <ErrorState
              size="section"
              onRetry={onRetry}
              testID="prayer-rooms-error"
            />
          ) : (
            <Empty
              size="section"
              title={
                hasPending
                  ? "승인을 기다리는 신청이 있어요"
                  : "참여 중인 기도방이 없어요"
              }
              actionLabel={hasPending ? "신청 보기" : "기도방 신청"}
              onAction={onOpenApply}
              testID="prayer-rooms-empty"
            />
          )}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader
          title="내 기도제목"
          onViewAll={() => router.push("/prayer/request")}
          style={styles.sectionHeader}
          testID="prayer-request-section-header"
        />
        <View style={styles.stack}>
          {overview.requests.length === 0 && overview.requestsFailed ? (
            <ErrorState
              size="section"
              onRetry={onRetry}
              testID="prayer-requests-error"
            />
          ) : overview.requests.length === 0 ? (
            <Empty
              size="section"
              title="등록된 기도제목이 없어요"
              actionLabel="작성하기"
              onAction={() => router.push("/modal/prayer-new")}
              testID="prayer-requests-empty"
            />
          ) : (
            overview.requests.map((item) => (
              <Card
                key={item.id}
                variant="view"
                testID={`prayer-request-card-${item.id}`}
              >
                <View style={styles.badgeRow}>
                  <Badge tone="neutral">{item.category}</Badge>
                  <Badge tone={requestStatusTones[item.status]}>
                    {requestStatusLabels[item.status]}
                  </Badge>
                </View>
                <AppText
                  variant="body"
                  weight="semibold"
                  style={styles.requestTitle}
                >
                  {item.title}
                </AppText>
                <AppText
                  variant="caption"
                  tone="muted"
                  numberOfLines={2}
                  style={styles.mutedText}
                >
                  {item.description}
                </AppText>
              </Card>
            ))
          )}
        </View>
      </View>
    </FadeInList>
  );
}

/**
 * 첫 번째 참여 기도방. 화면의 강조 카드 하나에 참여율을 보이고 `기도방 보기` 로 들어간다.
 * 이번 주 기도 완료는 기도방 상세 안에서 누른다.
 */
function FocusRoomCard({ room }: { room: PrayerOverviewRoom }) {
  return (
    <Card variant="accent" testID={`prayer-room-${room.id}`}>
      <View style={styles.roomCardMain}>
        <PrayerDayBadge weekday={room.weekday} period={room.period} />
        <View style={styles.cardText}>
          <AppText variant="body" weight="semibold">
            {roomTitle(room)}
          </AppText>
          <AppText variant="caption" tone="muted" style={styles.mutedText}>
            {`멤버 ${room.memberCount}명 · 이번 주 완료 ${room.completedCount ?? 0}명`}
          </AppText>
        </View>
      </View>
      <ProgressBar
        label="이번 주 기도 참여율"
        value={roomRate(room)}
        style={styles.focusProgress}
        testID={`prayer-room-${room.id}-progress`}
      />
      <View style={styles.focusActions}>
        <Button
          variant="text"
          onPress={() => router.push(`/prayer/${room.id}`)}
          testID={`prayer-room-${room.id}-action`}
        >
          기도방 보기
        </Button>
      </View>
    </Card>
  );
}

function PrayerApplySegment({ overview }: { overview: PrayerOverview }) {
  const openQuery = usePrayerOpenCohorts();
  const cancelApplication = useCancelPrayerApplication();
  const [cancelTarget, setCancelTarget] = useState<PrayerOverviewRoom | null>(
    null,
  );
  const pendingRooms = overview.rooms.filter(
    (room) => room.status === "pending",
  );
  const isPendingSlot = (room: PrayerOpenRoom) =>
    pendingRooms.some(
      (pending) =>
        pending.id === room.id ||
        (pending.weekday === room.weekday && pending.period === room.period),
    );

  const confirmCancel = () => {
    const applicationId = cancelTarget?.applicationId;
    setCancelTarget(null);
    if (!applicationId) return;
    cancelApplication.mutate(applicationId, {
      onError: (err) => {
        alertApiError(
          "신청 취소 실패",
          err,
          prayerApiErrorMessages,
          "참여 신청을 취소하지 못했어요. 다시 시도해주세요.",
        );
      },
    });
  };

  // 신청할 수 있는 방이 있을 때만 버튼을 맨 위에 둔다. 방 카드가 일요일까지 길게 이어져도 바로 누를 수 있다.
  const canApply = (openQuery.data?.length ?? 0) > 0;

  return (
    <FadeInList style={styles.contentFill}>
      {canApply ? (
        <View style={styles.applyPick}>
          <Button
            icon="calendar"
            onPress={() => router.push("/prayer/apply")}
            testID="prayer-apply-pick"
          >
            요일·시간 골라 신청하기
          </Button>
        </View>
      ) : null}
      {pendingRooms.length > 0 ? (
        <View style={styles.section}>
          <AppText variant="heading" style={styles.sectionTitle}>
            승인 대기 중인 신청
          </AppText>
          <View style={styles.stack}>
            {pendingRooms.map((room) => (
              <Card
                key={room.id}
                variant="view"
                testID={`prayer-pending-${room.id}`}
              >
                <View style={styles.roomCardMain}>
                  <PrayerDayBadge weekday={room.weekday} period={room.period} />
                  <View style={styles.cardText}>
                    <View style={styles.badgeRow}>
                      <AppText variant="body" weight="semibold">
                        {roomTitle(room)}
                      </AppText>
                      <Badge tone="warning">승인 대기</Badge>
                    </View>
                    <AppText
                      variant="caption"
                      tone="muted"
                      style={styles.mutedText}
                    >
                      관리자 승인 후 기도방에 참여해요
                    </AppText>
                  </View>
                </View>
                <View style={styles.cardAction}>
                  <Button
                    variant="secondary"
                    disabled={cancelApplication.isPending}
                    onPress={() => setCancelTarget(room)}
                    testID={`prayer-pending-${room.id}-cancel`}
                    accessibilityLabel="참여 신청 취소"
                  >
                    신청 취소
                  </Button>
                </View>
              </Card>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <AppText variant="heading" style={styles.sectionTitle}>
          신청할 수 있는 기도방
        </AppText>
        <View style={styles.stack}>
          {openQuery.isPending && !isQueryOffline(openQuery) ? (
            <ListSkeleton rows={3} thumbnail={false} />
          ) : isQueryOffline(openQuery) ||
            isQueryFailed(openQuery) ||
            !openQuery.data ? (
            <ErrorState
              size="section"
              error={openQuery.error}
              onRetry={() => void openQuery.refetch()}
              testID="prayer-open-error"
            />
          ) : openQuery.data.length === 0 ? (
            // 서버에 신청 기간 값이 아직 없어 기간은 보이지 않는다(백엔드 요청 중).
            <Empty
              size="section"
              icon="calendar"
              title="지금은 신청 기간이 아니에요"
              description="다음 기도방 신청이 열리면 여기에서 신청할 수 있어요."
              testID="prayer-open-empty"
            />
          ) : (
            openQuery.data.map((room) => (
              <OpenRoomCard
                key={room.id}
                room={room}
                pending={isPendingSlot(room)}
              />
            ))
          )}
        </View>
      </View>

      <ConfirmDialog
        visible={cancelTarget != null}
        title="기도방 신청을 취소할까요?"
        message="취소해도 다시 신청할 수 있어요. 그때는 다시 승인을 기다려야 해요."
        confirmText="신청 취소"
        cancelText="닫기"
        danger
        onCancel={() => setCancelTarget(null)}
        onConfirm={confirmCancel}
      />
    </FadeInList>
  );
}

/** 신청 가능한 기도방 한 줄. 이미 참여 중이거나 승인 대기면 누르지 않는 보기 카드. */
function OpenRoomCard({
  room,
  pending,
}: {
  room: PrayerOpenRoom;
  pending: boolean;
}) {
  const status = room.joined ? "참여중" : pending ? "승인 대기" : null;
  const body = (
    <View style={styles.roomCardMain}>
      <PrayerDayBadge weekday={room.weekday} period={room.period} />
      <View style={styles.cardText}>
        <View style={styles.badgeRow}>
          <AppText variant="body" weight="semibold">
            {roomTitle(room)}
          </AppText>
          {status ? (
            <Badge tone={room.joined ? "info" : "warning"}>{status}</Badge>
          ) : null}
        </View>
        <AppText variant="caption" tone="muted" style={styles.mutedText}>
          {`멤버 ${room.memberCount}명`}
        </AppText>
      </View>
    </View>
  );

  if (status) {
    return (
      <Card variant="view" testID={`prayer-open-${room.id}`}>
        {body}
      </Card>
    );
  }
  return (
    <Card
      onPress={() =>
        router.push({
          pathname: "/prayer/apply",
          params: { weekday: room.weekday, period: room.period },
        })
      }
      accessibilityLabel={`${roomTitle(room)} 신청`}
      testID={`prayer-open-${room.id}`}
    >
      {body}
    </Card>
  );
}
