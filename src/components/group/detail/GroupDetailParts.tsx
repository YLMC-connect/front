import { AppIcon } from "@/components/ui/app-icon";
import { useScaleHeightForFont } from "@/lib/fontScale";
import type { ComponentProps, ReactNode } from "react";
import { Pressable, View } from "react-native";
import { AppText, Avatar, Button, Card, Empty } from "@/components/ui";
import { theme } from "@/constants/theme";
import { formatRelativeTime } from "@/lib/relativeTime";
import type { GroupDetail } from "@/types/group";
import { styles } from "./groupDetailStyles";

/** 멤버 줄에 아바타를 몇 명까지 보이고 나머지는 "+N 더보기" 로 묶을지. */
const MEMBER_PREVIEW_LIMIT = 4;
/** 봉사 상세에서 담당자에게 미리 보일 신청자 수. 나머지는 전체보기. */
const APPLICANT_PREVIEW_LIMIT = 3;

/** 최근 공지. 가입한 분이 가장 자주 볼 것이라 이름 바로 아래에 둔다. 봉사는 공지가 없다. */
export function GroupNoticeSection({
  group,
  onOpen,
  onWrite,
}: {
  group: GroupDetail;
  onOpen: () => void;
  onWrite: () => void;
}) {
  if (!group.isJoined || group.kind === "service") return null;
  const latestNotice = group.notices[0];
  return latestNotice ? (
    <Card
      variant="accent"
      chevron
      onPress={onOpen}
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
      actionLabel={group.isLeader ? "공지 쓰기" : undefined}
      onAction={group.isLeader ? onWrite : undefined}
      style={styles.noticeCard}
      testID="group-notice-empty"
    />
  );
}

/** 소모임장(담당자)·인원·일정·장소를 담는 보기 카드. */
export function GroupInfoCard({ group }: { group: GroupDetail }) {
  const isService = group.kind === "service";
  const isClosed = group.status === "closed";
  const leaderName = group.leaderName;
  const current = group.currentMembers;
  const remainingSeats = Math.max(group.maxMembers - current, 0);
  return (
    <Card variant="view" style={styles.infoCard} testID="group-detail-info">
      <InfoLine icon="star" label={isService ? "담당자" : "소모임장"} first>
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
        <InfoLine icon="schedule" label={isService ? "날짜·시간" : "일정"}>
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
  );
}

/** 소모임은 멤버 줄, 봉사는 담당자에게만 신청자 명단. */
export function GroupPeopleSection({
  group,
  onViewAll,
}: {
  group: GroupDetail;
  onViewAll: () => void;
}) {
  const isLeader = group.isLeader;
  if (group.kind === "service" && !isLeader) return null;
  const visibleMembers =
    group.members.length > MEMBER_PREVIEW_LIMIT + 1
      ? group.members.slice(0, MEMBER_PREVIEW_LIMIT)
      : group.members;
  const hiddenMemberCount = group.members.length - visibleMembers.length;
  // 봉사 신청자: 담당자(개설한 사람) 자신은 빼고 신청한 사람만.
  const applicantNames = group.members.filter(
    (name) => name !== group.leaderName,
  );
  return group.kind === "service" ? (
    // 봉사 신청자 명단은 담당자만 본다. 신청한 성도에게는 다른 신청자를 보이지 않는다.
    <>
      <SectionTitle
        title="신청자"
        count={applicantNames.length}
        onViewAll={onViewAll}
        testID="volunteer-applicants-section"
      />
      {applicantNames.length === 0 ? (
        <AppText variant="label" tone="muted" style={styles.applicantEmpty}>
          아직 신청한 사람이 없어요.
        </AppText>
      ) : (
        applicantNames.slice(0, APPLICANT_PREVIEW_LIMIT).map((name) => (
          <View key={name} style={styles.applicantRow}>
            <Avatar name={name} size={32} />
            <AppText variant="label" weight="semibold">
              {name}
            </AppText>
          </View>
        ))
      )}
    </>
  ) : (
    <>
      <SectionTitle
        title="멤버"
        count={group.members.length}
        onViewAll={onViewAll}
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
            onPress={onViewAll}
            style={styles.memberItem}
            testID="group-members-more"
          >
            <View style={styles.moreAvatar}>
              <AppText variant="caption" tone="muted" weight="semibold">
                +{hiddenMemberCount}
              </AppText>
            </View>
            <AppText variant="caption" tone="muted" weight="regular">
              더보기
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </>
  );
}

/** 아래 버튼 바로 위에서 내 신청 상태나 승인 절차를 한 줄로 알린다. */
export function GroupMembershipHint({
  group,
  joinBlocked,
}: {
  group: GroupDetail;
  joinBlocked: boolean;
}) {
  const isService = group.kind === "service";
  const isMember = group.isJoined && !group.isLeader;
  const isApplicationPending = group.myApplicationStatus === "pending";
  const isApplicationRejected = group.myApplicationStatus === "rejected";
  // 가입 승인을 받는 모임이면 버튼을 누르기 전에 결과를 미리 알려 준다
  const showApprovalHint =
    !group.isJoined &&
    group.requiresApproval &&
    !isApplicationPending &&
    !isApplicationRejected &&
    !joinBlocked;
  return showApprovalHint ? (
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
  ) : isApplicationRejected && !joinBlocked ? (
    <AppText variant="label" tone="muted" style={styles.membershipHint}>
      {isService
        ? "지난 신청이 반려됐어요. 다시 신청할 수 있어요."
        : "지난 가입 신청이 반려됐어요. 다시 신청할 수 있어요."}
    </AppText>
  ) : null;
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
      <AppText variant="heading" style={styles.sectionTitle}>
        {title}
        {count !== undefined ? (
          <AppText variant="heading" tone="brand">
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
