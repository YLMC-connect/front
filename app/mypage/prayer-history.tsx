import { BlurTargetView } from "expo-blur";
import { useRouter } from "expo-router";
import { Fragment, useRef } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import { Screen } from "../../src/components/layout/Screen";
import {
  AppText,
  Badge,
  Button,
  Card,
  Empty,
  ErrorState,
  FadeInList,
  ListSkeleton,
  GlassTopBar,
  useGlassTopBarScroll,
} from "../../src/components/ui";
import { theme } from "../../src/constants/theme";
import { useMyPrayerHistory } from "../../src/hooks/usePrayers";
import { formatMyPageActivityDate } from "../../src/services/mypageMapper";
import type { PrayerHistoryItem } from "../../src/types/prayerApi";
import { PageScrollView } from "../../src/components/ui/no-scroll-edge";
import { usePullRefresh } from "../../src/hooks/usePullRefresh";
import { isQueryFailed, isQueryOffline } from "../../src/lib/queryState";

/** yoil 0(일)~6(토). */
const YOIL_LABELS = ["일", "월", "화", "수", "목", "금", "토"];

function historyTitle(item: PrayerHistoryItem) {
  if (item.cohortName) return item.cohortName;
  const day = item.yoil == null ? undefined : YOIL_LABELS[item.yoil];
  const slot =
    item.timeSlot === "AM" ? "오전" : item.timeSlot === "PM" ? "오후" : "";
  return day
    ? [`${day}요일`, slot, "기도방"].filter(Boolean).join(" ")
    : "기도방";
}

function historyPeriod(item: PrayerHistoryItem) {
  const start = item.joinedAt ? formatMyPageActivityDate(item.joinedAt) : "";
  const end = item.leftAt
    ? formatMyPageActivityDate(item.leftAt)
    : item.active
      ? "현재"
      : "";
  if (!start && !end) return undefined;
  return `${start} ~ ${end}`.trim();
}

function roleLabel(item: PrayerHistoryItem) {
  if (item.memberRole === "LEADER") return "팀장";
  if (item.memberRole === "MEMBER") return "멤버";
  return undefined;
}

function itemKey(item: PrayerHistoryItem, index: number) {
  return `${item.cohortId}-${item.joinedAt ?? index}`;
}

export default function PrayerHistoryScreen() {
  const router = useRouter();
  const history = useMyPrayerHistory();
  const rows = history.data ?? [];
  const current = rows.filter((item) => item.active);
  const past = rows.filter((item) => !item.active);
  const blurTarget = useRef<View | null>(null);
  const pull = usePullRefresh(() => history.refetch());
  const glass = useGlassTopBarScroll({
    contentPaddingTop: theme.spacing["2"],
  });

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        <BlurTargetView ref={blurTarget} style={styles.root}>
          <PageScrollView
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
            {history.isPending && !isQueryOffline(history) ? (
              <ListSkeleton rows={3} thumbnail={false} />
            ) : null}
            {isQueryOffline(history) || isQueryFailed(history) ? (
              <ErrorState
                message="활동 이력을 불러오지 못했어요. 다시 시도해주세요."
                onRetry={() => void history.refetch()}
              />
            ) : null}
            {!history.isPending && !history.isError && rows.length === 0 ? (
              <Empty
                icon="hands-pray"
                title="중보기도 활동이 없어요"
                description="기도방에 참여하면 활동 기간이 여기에 보여요."
                actionLabel="기도방 보러 가기"
                onAction={() => router.push("/prayer")}
                testID="prayer-history-empty"
              />
            ) : null}
            {rows.length > 0 ? (
              <FadeInList style={styles.stack}>
                {current.length > 0 ? (
                  <View style={styles.section}>
                    <AppText
                      variant="label"
                      weight="semibold"
                      tone="muted"
                      style={styles.sectionTitle}
                    >
                      지금 활동 중
                    </AppText>
                    {/* 지금 기도방은 화면의 강조 카드 하나에 담는다(보통 한 곳). */}
                    <Card variant="accent" testID="prayer-history-current">
                      {current.map((item, index) => (
                        <Fragment key={itemKey(item, index)}>
                          {index > 0 ? <View style={styles.divider} /> : null}
                          <CurrentRoom
                            item={item}
                            onOpen={() =>
                              router.push({
                                pathname: "/mypage/prayer/[id]",
                                params: { id: String(item.cohortId) },
                              })
                            }
                          />
                        </Fragment>
                      ))}
                    </Card>
                  </View>
                ) : null}
                {past.length > 0 ? (
                  <View style={styles.section}>
                    <AppText
                      variant="label"
                      weight="semibold"
                      tone="muted"
                      style={styles.sectionTitle}
                    >
                      지난 기도방
                    </AppText>
                    <Card variant="view" style={styles.pastCard}>
                      {past.map((item, index) => (
                        <PastRoom
                          key={itemKey(item, index)}
                          item={item}
                          last={index === past.length - 1}
                        />
                      ))}
                    </Card>
                  </View>
                ) : null}
              </FadeInList>
            ) : null}
          </PageScrollView>
        </BlurTargetView>
        <GlassTopBar
          title="중보기도 활동"
          back
          blurTarget={blurTarget}
          testID="prayer-history-top-bar"
        />
      </View>
    </Screen>
  );
}

function CurrentRoom({
  item,
  onOpen,
}: {
  item: PrayerHistoryItem;
  onOpen: () => void;
}) {
  const period = historyPeriod(item);
  const role = roleLabel(item);
  return (
    <View style={styles.currentRoom}>
      <View style={styles.titleRow}>
        <AppText variant="heading" style={styles.flexText}>
          {historyTitle(item)}
        </AppText>
        {role ? <Badge tone="info">{role}</Badge> : null}
      </View>
      {period ? (
        <AppText variant="label" tone="muted">
          {period}
        </AppText>
      ) : null}
      <View style={styles.openAction}>
        <Button
          variant="text"
          onPress={onOpen}
          testID={`prayer-history-open-${item.cohortId}`}
        >
          기도방 가기
        </Button>
      </View>
    </View>
  );
}

function PastRoom({ item, last }: { item: PrayerHistoryItem; last: boolean }) {
  const period = historyPeriod(item);
  const role = roleLabel(item);
  return (
    <View style={[styles.pastRow, last ? null : styles.pastRowDivider]}>
      <View style={styles.flexText}>
        <AppText variant="body" weight="semibold">
          {historyTitle(item)}
        </AppText>
        {period ? (
          <AppText variant="label" tone="muted">
            {period}
          </AppText>
        ) : null}
        {item.leaveReason ? (
          <AppText variant="label" tone="muted">
            {`종료 사유: ${item.leaveReason}`}
          </AppText>
        ) : null}
      </View>
      {role ? <Badge tone="neutral">{role}</Badge> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  body: {
    flexGrow: 1,
    paddingHorizontal: theme.layout.screenX,
    paddingBottom: theme.spacing["8"],
  },
  stack: {
    gap: theme.spacing["6"],
  },
  section: {
    gap: theme.spacing["2"],
  },
  sectionTitle: {
    paddingHorizontal: theme.spacing["1"],
  },
  divider: {
    height: 1,
    marginVertical: theme.spacing["4"],
    backgroundColor: theme.colors.border,
  },
  currentRoom: {
    gap: theme.spacing["1"],
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing["2"],
  },
  flexText: {
    flex: 1,
    minWidth: 0,
  },
  openAction: {
    alignItems: "flex-end",
    marginTop: theme.spacing["1"],
  },
  pastCard: {
    paddingVertical: 0,
  },
  pastRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing["3"],
    paddingVertical: theme.spacing["4"],
  },
  pastRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
});
