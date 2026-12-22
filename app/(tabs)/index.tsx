import { AppIcon } from "@/components/ui/app-icon";
import { Image } from "expo-image";
import { useRouter, type Href } from "expo-router";
import { useState } from "react";
import { Alert, Linking, StyleSheet, View } from "react-native";
import { UpcomingScheduleCard } from "../../src/components/home/UpcomingScheduleCard";
import { AnimatedLogoMark } from "../../src/components/brand/AnimatedLogoMark";
import { StickyHeaderScreen } from "../../src/components/layout/StickyHeaderScreen";
import { HEADER_LOGO_HEIGHT } from "../../src/components/ui/screen-header";
import {
  AppText,
  Avatar,
  Badge,
  Card,
  ConfirmDialog,
  ErrorState,
  FadeInList,
  ListSkeleton,
  MotionPressable,
} from "../../src/components/ui";
import { theme } from "../../src/constants/theme";
import {
  useAndroidBottomInset,
  withBottomInset,
} from "../../src/hooks/useAndroidBottomInset";
import { useHomeCards } from "../../src/hooks/useHome";
import { useAuthStore } from "../../src/store/authStore";
import { isQueryFailed } from "../../src/lib/queryState";

function resolveCategoryAndDate(
  timeLabel: string,
  explicitDate?: string,
): { category: string; date: string } {
  const parts = timeLabel.split(" · ");
  const category = parts[0]?.trim() || timeLabel;
  const date = explicitDate?.trim() || parts.slice(1).join(" · ").trim();
  return { category, date };
}

export default function HomeScreen() {
  const androidBottomInset = useAndroidBottomInset();
  const router = useRouter();
  const currentUser = useAuthStore((state) => state.currentUser);
  const cards = useHomeCards();
  const [sermonThumbFallback, setSermonThumbFallback] = useState(false);
  // 잘못 눌러 유튜브 앱으로 넘어가지 않게, 열기 전에 한 번 묻는다
  const [sermonConfirmOpen, setSermonConfirmOpen] = useState(false);
  const fullName = currentUser?.name?.trim() || "성도";
  const sundaySermon = cards.sermon.data ?? null;
  const dawnPrayer = cards.dawnPrayer.data ?? null;
  const dailyPrayer = cards.dailyPrayer.data ?? null;
  // 말씀과 설교를 모두 받지 못했을 때만 오류로 보인다. 하나만 실패하면 그 카드만 숨긴다.
  const isError =
    isQueryFailed(cards.sermon) && isQueryFailed(cards.dawnPrayer);
  const [expandedPrayerIds, setExpandedPrayerIds] = useState<string[]>([]);
  const toggleDailyPrayer = (id: string) =>
    setExpandedPrayerIds((prev) =>
      prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id],
    );
  const sermonMeta = sundaySermon
    ? resolveCategoryAndDate(sundaySermon.timeLabel, sundaySermon.dateLabel)
    : null;
  const dawnMeta = dawnPrayer
    ? resolveCategoryAndDate(dawnPrayer.timeLabel, dawnPrayer.dateLabel)
    : null;
  const sermonThumbnailUri = sundaySermon
    ? sermonThumbFallback
      ? sundaySermon.thumbnailUrl.replace(
          "/maxresdefault.jpg",
          "/hqdefault.jpg",
        )
      : sundaySermon.thumbnailUrl
    : "";

  return (
    <StickyHeaderScreen
      contentContainerStyle={withBottomInset(
        styles.content,
        androidBottomInset,
      )}
      testID="screen-home"
      title="열린문커넥트"
      // 소제목·고정 컨트롤이 없어 좁은 머리글. 제목 자리는 다른 탭과 같다(위 여백 20).
      compact
      titleContent={
        <View style={styles.brand}>
          <AnimatedLogoMark height={HEADER_LOGO_HEIGHT} />
          {/* 로고 이름: "열린문" 은 글자색, "커넥트" 는 브랜드색. */}
          <AppText variant="title" numberOfLines={1}>
            열린문
            <AppText variant="title" tone="brand">
              커넥트
            </AppText>
          </AppText>
        </View>
      }
      refreshing={cards.isRefetching}
      onRefresh={() => void cards.refetch()}
    >
      <View style={styles.body}>
        {/* 이름·아바타·"내 정보" 어디를 눌러도 마이페이지로 간다(한 줄 전체가 버튼). */}
        <MotionPressable
          accessibilityHint="마이페이지로 이동해요"
          accessibilityLabel={`${fullName}, 내 정보`}
          accessibilityRole="button"
          onPress={() => router.push("/mypage")}
          style={styles.greetingCard}
          testID="home-greeting"
        >
          <View style={styles.userRow}>
            <Avatar name={fullName} size={36} seed={fullName} />
            <AppText variant="heading" style={styles.userName}>
              {fullName}
            </AppText>
          </View>
          <View style={styles.profileButton} testID="home-open-mypage">
            <AppText variant="caption" tone="brand" style={styles.profileLabel}>
              내 정보
            </AppText>
            <AppIcon
              name="chevron-right"
              size={16}
              color={theme.colors.primaryStrong}
            />
          </View>
        </MotionPressable>

        <UpcomingScheduleCard />

        {isError ? (
          <View style={styles.errorWrap}>
            <ErrorState
              message="홈 정보를 불러오지 못했어요. 다시 시도해주세요."
              error={cards.sermon.error}
              onRetry={() => cards.refetch()}
            />
          </View>
        ) : (
          <View style={styles.cardsWrap}>
            {cards.dailyPrayer.isPending ? (
              <HomeCardLoading />
            ) : dailyPrayer ? (
              <FadeInList>
                <Card
                  variant="accent"
                  style={styles.dailyCard}
                  testID="home-daily-prayer"
                >
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.dailyCategoryBadge}>
                      <AppText
                        variant="caption"
                        tone="inverse"
                        style={styles.dailyCategoryBadgeText}
                      >
                        {dailyPrayer.isToday ? "오늘의 기도" : "지난 기도"}
                      </AppText>
                    </View>
                    <AppText variant="caption" tone="muted">
                      {dailyPrayer.dateLabel} {dailyPrayer.weekdayLabel}
                    </AppText>
                  </View>
                  {dailyPrayer.items.map((item, index) => {
                    const expanded = expandedPrayerIds.includes(item.id);
                    const body = (
                      <>
                        <AppText variant="heading" style={styles.dailyTitle}>
                          {item.title}
                        </AppText>
                        {item.summary ? (
                          <AppText variant="body" style={styles.dailySummary}>
                            {item.summary}
                          </AppText>
                        ) : null}
                        {item.content && expanded ? (
                          <AppText
                            variant="body"
                            style={styles.dailyContent}
                            testID="home-daily-prayer-content"
                          >
                            {item.content}
                          </AppText>
                        ) : null}
                        {item.content ? (
                          <View style={styles.dailyMoreRow}>
                            <AppText
                              variant="label"
                              weight="semibold"
                              tone="brand"
                            >
                              {expanded ? "접기" : "기도 내용 보기"}
                            </AppText>
                            <AppIcon
                              name={expanded ? "expand-less" : "expand-more"}
                              size={20}
                              color={theme.colors.primaryStrong}
                            />
                          </View>
                        ) : null}
                      </>
                    );
                    return (
                      <View
                        key={item.id}
                        style={index > 0 ? styles.dailyItemDivider : null}
                      >
                        {item.content ? (
                          <MotionPressable
                            accessibilityRole="button"
                            accessibilityState={{ expanded }}
                            onPress={() => toggleDailyPrayer(item.id)}
                            testID={`home-daily-prayer-item-${item.id}`}
                          >
                            {body}
                          </MotionPressable>
                        ) : (
                          body
                        )}
                      </View>
                    );
                  })}
                </Card>
              </FadeInList>
            ) : null}

            {cards.dawnPrayer.isPending ? (
              <HomeCardLoading />
            ) : dawnPrayer ? (
              <FadeInList>
                <Card
                  onPress={() => router.push(dawnPrayer.href as Href)}
                  chevron={false}
                  style={styles.cardInset}
                  testID="home-dawn-prayer"
                >
                  <View style={styles.cardHeaderRow}>
                    <Badge tone="info">
                      {dawnMeta?.category ?? dawnPrayer.timeLabel}
                    </Badge>
                    {dawnMeta?.date ? (
                      <AppText variant="caption" tone="muted">
                        {dawnMeta.date}
                      </AppText>
                    ) : null}
                  </View>
                  <AppText variant="heading" style={styles.dawnTitle}>
                    {dawnPrayer.title}
                  </AppText>
                  {dawnPrayer.summary ? (
                    <AppText
                      variant="body"
                      numberOfLines={2}
                      style={styles.dawnSummary}
                    >
                      {dawnPrayer.summary}
                    </AppText>
                  ) : null}
                  <View style={styles.dawnAction}>
                    <AppText variant="label" weight="semibold" tone="brand">
                      말씀요약 더 보기
                    </AppText>
                    <AppIcon
                      name="chevron-right"
                      size={18}
                      color={theme.colors.primaryStrong}
                    />
                  </View>
                </Card>
              </FadeInList>
            ) : null}

            {cards.sermon.isPending ? (
              <HomeCardLoading />
            ) : sundaySermon ? (
              <FadeInList>
                <Card
                  variant="press"
                  chevron={false}
                  accessibilityHint="유튜브에서 이번 주일 말씀 영상을 열지 묻습니다"
                  accessibilityLabel={`${sundaySermon.timeLabel} ${sundaySermon.title}`}
                  accessibilityRole="button"
                  onPress={() => {
                    if (sundaySermon.videoUrl) setSermonConfirmOpen(true);
                  }}
                  style={styles.sermonCard}
                  testID="home-sunday-sermon"
                >
                  <View style={styles.sermonHeader}>
                    <Badge tone="info">
                      {sermonMeta?.category ?? sundaySermon.timeLabel}
                    </Badge>
                    {sermonMeta?.date ? (
                      <AppText variant="caption" tone="muted">
                        {sermonMeta.date}
                      </AppText>
                    ) : null}
                  </View>
                  <View style={styles.sermonInsetThumbWrap}>
                    <Image
                      accessibilityIgnoresInvertColors
                      contentFit="cover"
                      onError={() => {
                        if (!sermonThumbFallback) {
                          setSermonThumbFallback(true);
                        }
                      }}
                      source={{ uri: sermonThumbnailUri }}
                      style={styles.sermonThumb}
                      testID="home-sunday-sermon-thumbnail"
                      transition={180}
                    />
                    <View
                      pointerEvents="none"
                      style={styles.sermonYoutubeBadge}
                    >
                      <View style={styles.sermonYoutubeDot} />
                      <AppText
                        variant="caption"
                        tone="inverse"
                        style={styles.sermonYoutubeBadgeText}
                      >
                        YouTube 설교 보기
                      </AppText>
                    </View>
                  </View>
                  <View style={styles.sermonContent}>
                    <AppText variant="heading" style={styles.dawnTitle}>
                      {sundaySermon.title}
                    </AppText>
                    <AppText variant="label" tone="muted">
                      {sundaySermon.summary}
                    </AppText>
                  </View>
                </Card>
              </FadeInList>
            ) : null}
          </View>
        )}
      </View>
      <ConfirmDialog
        visible={sermonConfirmOpen}
        title="유튜브에서 말씀을 볼까요?"
        message="유튜브 앱으로 이동해요."
        confirmText="유튜브로 이동"
        cancelText="취소"
        onCancel={() => setSermonConfirmOpen(false)}
        onConfirm={() => {
          setSermonConfirmOpen(false);
          if (sundaySermon?.videoUrl) {
            Linking.openURL(sundaySermon.videoUrl).catch(() =>
              Alert.alert(
                "설교를 열지 못했어요",
                "인터넷 연결을 확인하고 다시 시도해주세요.",
              ),
            );
          }
        }}
      />
    </StickyHeaderScreen>
  );
}

/** 아직 받지 못한 카드 자리. */
function HomeCardLoading() {
  return (
    <View style={styles.loading} testID="home-card-loading">
      <ListSkeleton rows={1} />
    </View>
  );
}

const styles = StyleSheet.create({
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
  },
  content: {
    paddingBottom: 112,
  },
  profileButton: {
    minHeight: theme.layout.touchTarget,
    paddingVertical: theme.spacing[1],
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  profileLabel: {
    fontWeight: theme.fontWeight.semibold,
  },
  loading: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[2],
  },
  errorWrap: {
    paddingHorizontal: theme.layout.screenX,
    paddingTop: theme.spacing[6],
  },
  body: {
    gap: theme.layout.screenX,
    paddingTop: theme.spacing[1],
  },
  cardsWrap: {
    gap: theme.layout.screenX,
  },
  greetingCard: {
    marginHorizontal: theme.layout.screenX,
    paddingVertical: theme.spacing[1],
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  userRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  userName: {
    flexShrink: 1,
  },
  // 오늘의 기도는 홈의 강조 카드(accent, primary-subtle 바탕) 하나.
  dailyCard: {
    marginHorizontal: theme.layout.screenX,
  },
  dailyEyebrow: {
    marginBottom: theme.spacing[1],
    opacity: 0.92,
  },
  dailyTitle: {
    marginTop: theme.spacing[1],
    marginBottom: theme.spacing[2],
  },
  dailySummary: {
    opacity: 0.92,
  },
  dailyContent: {
    marginTop: theme.spacing[2],
  },
  dailyMoreRow: {
    alignSelf: "flex-end",
    flexDirection: "row",
    gap: 2,
    alignItems: "center",
    minHeight: theme.layout.touchTarget,
  },
  dailyItemDivider: {
    marginTop: theme.spacing[4],
    paddingTop: theme.spacing[4],
    borderTopWidth: 1,
    borderTopColor: theme.colors.primary200,
  },
  // 주일 말씀은 사진·머리글이 각자 안쪽 여백을 가져 카드 안쪽 여백을 비운다.
  sermonCard: {
    marginHorizontal: theme.layout.screenX,
    padding: 0,
  },
  cardInset: {
    marginHorizontal: theme.layout.screenX,
  },
  sermonContent: {
    padding: theme.layout.cardPadding,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: theme.spacing[3],
  },
  dailyCategoryBadge: {
    minHeight: theme.size.badgeHeight,
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: theme.spacing[1],
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.primaryStrong,
  },
  dailyCategoryBadgeText: {
    fontWeight: theme.fontWeight.semibold,
  },
  dawnTitle: {
    marginBottom: theme.spacing[2],
  },
  dawnSummary: {
    marginBottom: theme.spacing[3],
  },
  dawnAction: {
    alignSelf: "flex-end",
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  sermonHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: theme.layout.cardPadding,
    paddingTop: theme.layout.cardPadding,
    paddingBottom: theme.spacing[3],
  },
  sermonInsetThumbWrap: {
    position: "relative",
    marginHorizontal: theme.layout.cardPadding,
    aspectRatio: 16 / 9,
    borderRadius: theme.radius.md,
    overflow: "hidden",
    backgroundColor: theme.colors.surfaceSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  sermonThumb: {
    width: "100%",
    height: "100%",
  },
  sermonYoutubeBadge: {
    position: "absolute",
    right: 12,
    bottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.full,
    backgroundColor: "rgba(25, 31, 40, 0.76)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.16)",
  },
  sermonYoutubeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.dangerIcon,
  },
  sermonYoutubeBadgeText: {
    fontWeight: theme.fontWeight.semibold,
  },
});
