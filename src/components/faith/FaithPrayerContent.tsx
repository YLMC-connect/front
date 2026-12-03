import { router } from "expo-router";
import { prayerApiErrorMessages } from "../../constants/apiErrorMessages";
import { getApiErrorMessage } from "../../lib/apiErrorMessage";
import { useState } from "react";
import { Alert, View } from "react-native";
import type {
  PrayerOpenRoom,
  PrayerOverview,
  PrayerOverviewRoom,
} from "../../types/prayer";
import {
  useCancelPrayerApplication,
  usePrayerOpenCohorts,
  usePrayerOverview,
  useTogglePrayerCompletion,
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
  weekdayLabels,
} from "./faithLabels";
import { styles } from "./faithSectionsStyles";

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
  const { data, isError, isPending, refetch } = usePrayerOverview();

  if (isPending) return <OverviewLoading />;
  if (isError || !data) {
    return (
      <ErrorState
        message="기도 정보를 다시 불러와주세요."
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
    />
  );
}

function PrayerMineSegment({
  overview,
  onOpenApply,
}: {
  overview: PrayerOverview;
  onOpenApply: () => void;
}) {
  const joinedRooms = overview.rooms.filter((room) => room.status === "joined");
  const hasPending = overview.rooms.some((room) => room.status === "pending");
  const [firstRoom, ...otherRooms] = joinedRooms;

  return (
    <FadeInList style={styles.contentFill}>
      <View style={styles.section}>
        <AppText variant="heading" style={styles.sectionTitle}>
          내 기도방
        </AppText>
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
          {overview.requests.length === 0 ? (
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
                  <Badge tone="info">{requestStatusLabels[item.status]}</Badge>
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

      <View style={styles.bottomActions}>
        <View style={styles.bottomAction}>
          <Button
            variant="secondary"
            onPress={onOpenApply}
            testID="prayer-open-apply"
          >
            기도방 신청
          </Button>
        </View>
        <View style={styles.bottomAction}>
          <Button
            variant="secondary"
            onPress={() => router.push("/modal/prayer-new")}
            testID="prayer-write"
          >
            기도제목 작성
          </Button>
        </View>
      </View>
    </FadeInList>
  );
}

/** 첫 번째 참여 기도방. 화면의 강조 카드 하나에 참여율과 이번 주 완료를 함께 둔다. */
function FocusRoomCard({ room }: { room: PrayerOverviewRoom }) {
  const toggleCompletion = useTogglePrayerCompletion(room.id);
  const completed = room.myCompleted === true;

  const handleToggle = () => {
    toggleCompletion.mutate(completed, {
      onError: (err) => {
        Alert.alert(
          "기도 완료 실패",
          getApiErrorMessage(
            err,
            prayerApiErrorMessages,
            "기도 완료를 처리하지 못했어요. 다시 시도해주세요.",
          ),
        );
      },
    });
  };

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
          variant={completed ? "secondary" : "primary"}
          icon="check"
          loading={toggleCompletion.isPending}
          disabled={toggleCompletion.isPending}
          onPress={handleToggle}
          testID="prayer-room-complete"
        >
          {completed ? "이번 주 기도 완료됨" : "이번 주 기도 완료"}
        </Button>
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
        Alert.alert(
          "신청 취소 실패",
          getApiErrorMessage(
            err,
            prayerApiErrorMessages,
            "참여 신청을 취소하지 못했어요. 다시 시도해주세요.",
          ),
        );
      },
    });
  };

  return (
    <FadeInList style={styles.contentFill}>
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
          {openQuery.isPending ? (
            <ListSkeleton rows={3} thumbnail={false} />
          ) : openQuery.isError ? (
            <ErrorState
              size="section"
              error={openQuery.error}
              onRetry={() => void openQuery.refetch()}
              testID="prayer-open-error"
            />
          ) : openQuery.data.length === 0 ? (
            <Empty
              size="section"
              title="지금 신청할 수 있는 기도방이 없어요"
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

      <View style={styles.bottomActions}>
        <View style={styles.bottomAction}>
          <Button
            variant="secondary"
            onPress={() => router.push("/prayer/apply")}
            testID="prayer-apply-pick"
          >
            요일·시간 골라 신청하기
          </Button>
        </View>
      </View>

      <ConfirmDialog
        visible={cancelTarget != null}
        title="기도방 신청을 취소할까요?"
        message="다시 신청하면 승인을 기다려야 해요."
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
