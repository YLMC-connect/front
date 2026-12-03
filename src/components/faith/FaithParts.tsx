import { View } from "react-native";
import { Text } from "@/components/ui/text";
import type { PrayerPeriod, PrayerWeekday } from "../../types/prayer";
import { ListSkeleton } from "../ui";
import { periodLabels, weekdayLabels } from "./faithLabels";
import { styles } from "./faithSectionsStyles";

export function OverviewLoading() {
  return (
    <View style={styles.overviewState}>
      <ListSkeleton rows={3} thumbnail={false} />
    </View>
  );
}

export function PrayerDayBadge({
  weekday,
  period,
}: {
  weekday: PrayerWeekday;
  period: PrayerPeriod;
}) {
  return (
    <View style={styles.dayBadge}>
      <Text style={styles.dayText}>{weekdayLabels[weekday].short}</Text>
      <Text style={styles.timeText}>{periodLabels[period]}</Text>
    </View>
  );
}
