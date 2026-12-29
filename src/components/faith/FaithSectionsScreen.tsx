import { useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  usePrayerOpenCohorts,
  usePrayerOverview,
} from "../../hooks/usePrayers";
import { useBackToMore } from "../../hooks/useBackToMore";
import { useScaleHeightForFont } from "../../lib/fontScale";
import { StickyHeaderScreen } from "../layout/StickyHeaderScreen";
import { SegmentedTabs } from "../ui";
import {
  PrayerContent,
  prayerSegments,
  type PrayerSegment,
} from "./FaithPrayerContent";
import { PrayerFloatingMenu } from "./FaithParts";
import { PRAYER_BODY_BOTTOM, styles } from "./faithSectionsStyles";

const SEGMENT_STICKY_HEIGHT = 60;

/** 기도 첫 화면(더보기에서 연다). 삶공부는 `LifeStudyListScreen` 을 쓴다. */
export function FaithSectionsScreen() {
  const scaleForFont = useScaleHeightForFont();
  const [segment, setSegment] = useState<PrayerSegment>("mine");
  const prayerQuery = usePrayerOverview();
  // 신청 가능한 기도방은 '기도방 신청' 세그먼트를 볼 때만 받는다
  const openQuery = usePrayerOpenCohorts({ enabled: segment === "apply" });
  const goBack = useBackToMore();
  const insets = useSafeAreaInsets();

  return (
    <StickyHeaderScreen
      contentContainerStyle={[
        styles.body,
        { paddingBottom: PRAYER_BODY_BOTTOM + insets.bottom },
      ]}
      testID="screen-faith"
      title="기도"
      onBack={goBack}
      subtitle="함께 기도하고 응답을 나눠요"
      refreshing={
        prayerQuery.isRefetching ||
        (segment === "apply" && openQuery.isRefetching)
      }
      onRefresh={() => {
        void prayerQuery.refetch();
        if (segment === "apply") void openQuery.refetch();
      }}
      stickyControls={
        <SegmentedTabs
          items={prayerSegments}
          active={segment}
          onChange={setSegment}
          style={[styles.segmented, { height: scaleForFont(40) }]}
          testIDPrefix="prayer-segment"
        />
      }
      stickyControlsHeight={scaleForFont(SEGMENT_STICKY_HEIGHT)}
      stickyControlsHideMode="direction"
      overlay={<PrayerFloatingMenu />}
    >
      <PrayerContent segment={segment} onChangeSegment={setSegment} />
    </StickyHeaderScreen>
  );
}
