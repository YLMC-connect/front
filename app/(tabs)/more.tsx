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
  ThinBar,
} from "../../src/components/ui";
import { ProgressBar } from "../../src/components/ui/progress-bar";
import { theme } from "../../src/constants/theme";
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
          accessibilityHint="마이페이지로 이동해요"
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
          chevron
          onPress={() => router.push("/prayer")}
          style={styles.card}
          testID="more-prayer"
        >
          <AppText variant="heading">기도</AppText>
          <AppText variant="body" tone="muted">
            {prayer.line}
          </AppText>
          {prayer.rate != null ? (
            <ProgressBar
              label="이번 주 기도 참여율"
              value={prayer.rate}
              style={styles.progress}
              testID="more-prayer-progress"
            />
          ) : null}
        </Card>

        <Card
          onPress={() => router.push("/life-study")}
          style={styles.card}
          testID="more-life-study"
        >
          <AppText variant="heading">삶공부</AppText>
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
          {lifeStudy.line ? (
            <AppText variant="body" tone="muted">
              {lifeStudy.line}
            </AppText>
          ) : null}
        </Card>
      </View>
    </StickyHeaderScreen>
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
  course: {
    marginTop: theme.spacing[3],
  },
  courseBar: {
    marginTop: theme.spacing[2],
  },
  progress: {
    marginTop: theme.spacing[3],
  },
});
