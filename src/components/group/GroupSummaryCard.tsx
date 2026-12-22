import { StyleSheet, View } from "react-native";
import { AppText, Badge, BarFooter, Card, CardTitleRow, ThinBar } from "../ui";
import { theme } from "../../constants/theme";

/** 남은 자리 글자. 정원이 차면 "자리가 없어요". */
export function remainingSeatsLabel(current: number, max: number) {
  const remaining = max - current;
  return remaining > 0 ? `${remaining}자리 남음` : "자리가 없어요";
}

/**
 * 동행 모임 한 장 = 누르기 카드: 배지 → 이름 → 한 줄 정보(일정·장소 등) → 인원 막대와 남은 자리.
 * 동행 탭 목록과 마이페이지 활동 내역이 같은 모양을 쓴다. 동행에는 사진이 없다(서버에 이미지 필드 없음).
 */
export function GroupSummaryCard({
  name,
  statusLabel,
  statusTone = "neutral",
  categoryName,
  info,
  currentMembers,
  maxMembers,
  memberPrefix = "",
  showSeats = true,
  dimmed = false,
  onPress,
  testID,
}: {
  name: string;
  /** 없으면 상태 배지를 그리지 않는다. */
  statusLabel?: string;
  statusTone?: "success" | "warning" | "danger" | "neutral";
  categoryName?: string;
  /** 이름 아래 회색 한 줄. 비면 그리지 않는다. */
  info?: string;
  currentMembers: number;
  /** 없거나 0 이면 막대 대신 인원만 적는다. */
  maxMembers?: number | null;
  /** 인원 앞 글자(봉사는 "참여 "). */
  memberPrefix?: string;
  /** 남은 자리를 보일지. 모집이 끝났으면 신청할 수 없으니 숨긴다. */
  showSeats?: boolean;
  /** 끝난 모임은 일부러 덜 보이게 흐린다(디자인 시스템 opacity-disabled). */
  dimmed?: boolean;
  onPress: () => void;
  testID: string;
}) {
  const hasCapacity = typeof maxMembers === "number" && maxMembers > 0;
  const memberLabel = hasCapacity
    ? `${memberPrefix}${currentMembers} / ${maxMembers}명`
    : `${memberPrefix}${currentMembers}명`;
  const seatsLabel =
    hasCapacity && showSeats
      ? remainingSeatsLabel(currentMembers, maxMembers)
      : "";

  return (
    <View style={[styles.wrap, dimmed ? styles.dimmed : null]}>
      <Card
        variant="press"
        chevron={false}
        testID={testID}
        onPress={onPress}
        accessibilityLabel={[name, statusLabel, info, memberLabel, seatsLabel]
          .filter(Boolean)
          .join(", ")}
      >
        {statusLabel || categoryName ? (
          <View style={styles.badges}>
            {statusLabel ? (
              <Badge tone={statusTone}>{statusLabel}</Badge>
            ) : null}
            {categoryName ? <Badge tone="neutral">{categoryName}</Badge> : null}
          </View>
        ) : null}
        <CardTitleRow style={statusLabel || categoryName ? styles.title : null}>
          <AppText variant="body" weight="semibold" numberOfLines={2}>
            {name}
          </AppText>
        </CardTitleRow>
        {info ? (
          <AppText
            variant="label"
            tone="muted"
            numberOfLines={1}
            testID={`${testID}-where`}
          >
            {info}
          </AppText>
        ) : null}
        {/* 인원·남은 자리는 카드 낭독 이름에 이미 있어 막대는 따로 읽지 않는다(TalkBack 중복 방지). */}
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {hasCapacity ? (
            // 삶공부 신청 인원 막대와 같은 모양: 얇은 막대 아래 인원 · 남은 자리(파랑)
            <View style={styles.progress} testID={`${testID}-member-count`}>
              <ThinBar
                value={(currentMembers / maxMembers) * 100}
                label={memberLabel}
              />
              <BarFooter
                left={memberLabel}
                right={seatsLabel || undefined}
                rightTone={currentMembers < maxMembers ? "brand" : "muted"}
              />
            </View>
          ) : (
            <AppText
              variant="label"
              weight="semibold"
              style={styles.progress}
              testID={`${testID}-member-count`}
            >
              {memberLabel}
            </AppText>
          )}
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: "stretch",
  },
  dimmed: {
    opacity: theme.opacity.disabled,
  },
  badges: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: theme.spacing[2],
  },
  title: {
    marginTop: theme.spacing[2],
  },
  progress: {
    marginTop: theme.spacing[3],
  },
});
