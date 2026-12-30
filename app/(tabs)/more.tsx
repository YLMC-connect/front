import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { AppIcon } from "../../src/components/ui/app-icon";
import { CohortTitle } from "../../src/components/life-study/LifeStudyCardParts";
import { StickyHeaderScreen } from "../../src/components/layout/StickyHeaderScreen";
import {
  lifeStudyCardState,
  prayerCardState,
} from "../../src/components/more/moreCardText";
import {
  AppText,
  Avatar,
  BarFooter,
  Card,
  MotionPressable,
  Skeleton,
  ThinBar,
} from "../../src/components/ui";
import { ProgressBar } from "../../src/components/ui/progress-bar";
import { theme } from "../../src/constants/theme";
import { isQueryOffline } from "../../src/lib/queryState";
import {
  useAndroidBottomInset,
  withBottomInset,
} from "../../src/hooks/useAndroidBottomInset";
import { useMyLifeStudies } from "../../src/hooks/useLifeStudyCourses";
import { usePrayerOverview } from "../../src/hooks/usePrayers";
import { useAuthStore } from "../../src/store/authStore";

/** 기능마다 카드 하나. 이름 아래에 내 상황을 보인다. 홈에서 바로 열리는 화면과 아직 쓸 수 없는 기능은 넣지 않는다. */
export default function MoreScreen() {
  const router = useRouter();
  const androidBottomInset = useAndroidBottomInset();
  const name =
    useAuthStore((state) => state.currentUser)?.name?.trim() || "성도";
  const prayers = usePrayerOverview();
  const courses = useMyLifeStudies();
  const prayer = prayerCardState(prayers.data);
  const lifeStudy = lifeStudyCardState(courses.data);
  // 인터넷이 끊겨 멈춰 있으면 자리만 계속 보이지 않게 소개 문구를 쓴다.
  const prayerLoading = prayers.isPending && !isQueryOffline(prayers);
  const lifeStudyLoading = courses.isPending && !isQueryOffline(courses);

  return (
    <StickyHeaderScreen
      testID="screen-more"
      title="더보기"
      // 소제목·고정 컨트롤이 없어 홈처럼 좁은 머리글을 쓴다.
      compact
      contentContainerStyle={withBottomInset(
        styles.content,
        androidBottomInset,
      )}
      refreshing={prayers.isRefetching || courses.isRefetching}
      onRefresh={() => {
        void prayers.refetch();
        void courses.refetch();
      }}
    >
      <View style={styles.body}>
        <MotionPressable
          accessibilityHint="내 정보로 이동해요"
          accessibilityLabel={`${name}, 내 정보`}
          accessibilityRole="button"
          onPress={() => router.push("/mypage")}
          style={styles.profile}
          testID="more-open-mypage"
        >
          <Avatar name={name} size={44} seed={name} />
          <AppText variant="heading" style={styles.profileName}>
            {name}
          </AppText>
          <View style={styles.profileLink}>
            <AppText variant="label" tone="muted">
              내 정보
            </AppText>
            <AppIcon
              name="chevron-right"
              size={16}
              color={theme.colors.textMuted}
            />
          </View>
        </MotionPressable>

        <Card
          variant="accent"
          onPress={() => router.push("/prayer")}
          style={styles.card}
          testID="more-prayer"
        >
          <CardHeader title="기도" link="기도방 보기" />
          {prayerLoading ? (
            <LoadingLines
              gap={theme.spacing[2]}
              barHeight={8}
              barLast
              testID="more-prayer-loading"
            />
          ) : (
            <AppText variant="body" tone="muted">
              {prayer.line}
            </AppText>
          )}
          {!prayerLoading && prayer.rate != null ? (
            <ProgressBar
              label="이번 주 기도 참여율"
              value={prayer.rate}
              style={styles.progress}
              testID="more-prayer-progress"
            />
          ) : null}
        </Card>

        <Card
          chevron={false}
          onPress={() => router.push("/life-study")}
          style={styles.card}
          testID="more-life-study"
        >
          <CardHeader title="삶공부" link="과정 보기" />
          {lifeStudyLoading ? (
            <View style={styles.course}>
              <LoadingLines
                gap={theme.spacing[1]}
                barHeight={4}
                testID="more-life-study-loading"
              />
            </View>
          ) : null}
          {lifeStudy.rows.map((row) => (
            <View
              key={row.key}
              style={styles.course}
              testID={`more-life-study-${row.key}`}
            >
              <CohortTitle cohort={row.cohort} title={row.name} />
              {row.progress != null ? (
                <View style={styles.courseBar}>
                  <ThinBar value={row.progress} label={row.left} />
                </View>
              ) : null}
              <BarFooter left={row.left} right={row.right} />
            </View>
          ))}
          {!lifeStudyLoading && lifeStudy.line ? (
            <AppText variant="body" tone="muted">
              {lifeStudy.line}
            </AppText>
          ) : null}
        </Card>
      </View>
    </StickyHeaderScreen>
  );
}

/**
 * 카드 제목 줄. 누르면 열리는 곳을 오른쪽 끝에 홈의 "캘린더 ›" 와 같은 모양으로 적는다.
 * 카드 전체가 버튼이라 글자는 따로 눌리지 않는다. 화살표가 옆 칸을 차지하지 않아 내용이 카드 끝까지 간다.
 */
function CardHeader({ title, link }: { title: string; link: string }) {
  return (
    <View style={styles.cardHeader}>
      <AppText variant="heading" style={styles.cardTitle}>
        {title}
      </AppText>
      <View style={styles.cardLink}>
        <AppText variant="label" weight="semibold" tone="brand">
          {link}
        </AppText>
        <AppIcon
          name="chevron-right"
          size={16}
          color={theme.colors.primaryStrong}
        />
      </View>
    </View>
  );
}

/**
 * 받는 동안의 자리. 다 받은 뒤와 높이가 같게 같은 글자 줄과 막대 높이로 잡아 카드가 늘어나지 않는다.
 * barLast: 기도(참여율 글 → 막대), 아니면 삶공부(막대 → 주차 글).
 */
function LoadingLines({
  gap,
  barHeight,
  barLast = false,
  testID,
}: {
  gap: number;
  barHeight: number;
  barLast?: boolean;
  testID: string;
}) {
  const bar = <Skeleton height={barHeight} radius={theme.radius.full} />;
  const caption = <LoadingText variant="caption" width="40%" />;
  return (
    <View
      accessible
      accessibilityLabel="불러오는 중"
      accessibilityRole="progressbar"
      testID={testID}
    >
      <LoadingText variant="body" width="64%" />
      <View
        style={{
          gap,
          marginTop: barLast ? theme.spacing[4] : theme.spacing[2],
        }}
      >
        {barLast ? caption : bar}
        {barLast ? bar : caption}
      </View>
    </View>
  );
}

/** 글자 한 줄 자리. 보이지 않는 글자가 높이를 잡아 글씨 크기를 키워도 맞는다. */
function LoadingText({
  variant,
  width,
}: {
  variant: "body" | "caption";
  width: `${number}%`;
}) {
  return (
    <View style={styles.loadingText}>
      <AppText variant={variant}> </AppText>
      <Skeleton
        height={theme.typography[variant].fontSize}
        style={styles.loadingBox}
        width={width}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // 떠 있는 탭 막대에 마지막 카드가 가리지 않게 다른 탭과 같은 아래 여백을 둔다.
  content: {
    paddingBottom: 112,
  },
  body: {
    gap: theme.layout.listGap,
  },
  profile: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
    marginHorizontal: theme.layout.screenX,
    paddingVertical: theme.spacing[2],
  },
  profileName: {
    flex: 1,
    minWidth: 0,
  },
  profileLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  card: {
    gap: theme.spacing[1],
    marginHorizontal: theme.layout.screenX,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[3],
  },
  cardTitle: {
    flex: 1,
    minWidth: 0,
  },
  cardLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  course: {
    marginTop: theme.spacing[3],
  },
  courseBar: {
    marginTop: theme.spacing[2],
  },
  loadingText: {
    justifyContent: "center",
  },
  loadingBox: {
    position: "absolute",
  },
  progress: {
    marginTop: theme.spacing[3],
  },
});
