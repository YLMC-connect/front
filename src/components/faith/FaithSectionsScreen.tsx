import { useState } from "react";
import {
  usePrayerOpenCohorts,
  usePrayerOverview,
} from "../../hooks/usePrayers";
import {
  useAndroidBottomInset,
  withBottomInset,
} from "../../hooks/useAndroidBottomInset";
import { useTabReselect } from "../../hooks/useTabReselect";
import { useScaleHeightForFont } from "../../lib/fontScale";
import { StickyHeaderScreen } from "../layout/StickyHeaderScreen";
import { SegmentedTabs } from "../ui";
import {
  PrayerContent,
  prayerSegments,
  type PrayerSegment,
} from "./FaithPrayerContent";
import { PrayerFloatingMenu } from "./FaithParts";
import { styles } from "./faithSectionsStyles";

const SEGMENT_STICKY_HEIGHT = 60;

/** 기도 탭 화면. 삶공부 탭은 `LifeStudyListScreen` 을 쓴다. */
export function FaithSectionsScreen() {
  const androidBottomInset = useAndroidBottomInset();
  const scaleForFont = useScaleHeightForFont();
  const [segment, setSegment] = useState<PrayerSegment>("mine");
  const prayerQuery = usePrayerOverview();
  // 신청 가능한 기도방은 '기도방 신청' 세그먼트를 볼 때만 받는다
  const openQuery = usePrayerOpenCohorts({ enabled: segment === "apply" });
  // 기도 탭을 다시 누르면 첫 세그먼트(내 기도)로 돌아간다
  useTabReselect(() => setSegment("mine"));

  return (
    <StickyHeaderScreen
      contentContainerStyle={withBottomInset(styles.body, androidBottomInset)}
      testID="screen-faith"
      title="기도"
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
