import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { Image, Pressable, View, useWindowDimensions } from "react-native";
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, VisualThumb } from "@/components/ui";
import { theme } from "@/constants/theme";
import type { MarketDetail } from "@/types/market";
import { CarouselSlide, CenterBadge } from "./MarketDetailParts";
import { styles } from "./marketDetailStyles";

/** 상세 맨 위 사진. 옆으로 넘기고, 누르면 크게 본다. */
export function MarketHero({
  market,
  onOpenPhoto,
}: {
  market: MarketDetail;
  onOpenPhoto: (index: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scrollX = useSharedValue(0);
  // 사진 장수 표시(1 / 3)용. 넘김이 멈출 때만 바꾼다.
  const [photoIndex, setPhotoIndex] = useState(0);
  const onHeroScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });
  const photoCount = market.images?.length ?? 0;
  const isReserved = market.status === "reserved";
  const isDone = market.status === "done";
  return (
    <View style={[styles.hero, { height: width }]}>
      <Animated.ScrollView
        bounces={false}
        decelerationRate="fast"
        directionalLockEnabled
        disableIntervalMomentum
        horizontal
        nestedScrollEnabled
        onScroll={onHeroScroll}
        onMomentumScrollEnd={(event) =>
          setPhotoIndex(
            Math.round(event.nativeEvent.contentOffset.x / Math.max(width, 1)),
          )
        }
        pagingEnabled
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
        snapToAlignment="start"
        snapToInterval={Math.max(width, 1)}
        testID="market-hero-carousel"
      >
        {market.images && market.images.length > 0
          ? market.images.map((uri, index, images) => (
              <CarouselSlide
                key={`${uri}-${index}`}
                index={index}
                scrollX={scrollX}
                width={width}
              >
                <Pressable
                  accessibilityHint="사진을 크게 봅니다"
                  accessibilityLabel={`${market.title} 사진 ${index + 1}/${images.length}`}
                  accessibilityRole="imagebutton"
                  onPress={() => onOpenPhoto(index)}
                  testID={`market-hero-photo-${index}`}
                >
                  <Image
                    resizeMode="cover"
                    source={{ uri }}
                    style={[styles.heroThumb, { width, height: width }]}
                  />
                </Pressable>
              </CarouselSlide>
            ))
          : [0, 1, 2].map((offset) => (
              <CarouselSlide
                key={offset}
                index={offset}
                scrollX={scrollX}
                width={width}
              >
                <VisualThumb
                  size={width}
                  seed={market.thumbSeed + offset}
                  style={{ width, height: width, borderRadius: 0 }}
                />
              </CarouselSlide>
            ))}
      </Animated.ScrollView>
      {/* 사진 위 헤더: 60% → 40% → 0% 어두운 그라데이션. 상태 표시줄·뒤로 버튼이 읽히게, 상단바 바로 아래(safe-top + 상단바 + 24)에서 사라진다 */}
      <LinearGradient
        colors={theme.scrim.photoHeader.colors}
        end={{ x: 0.5, y: 1 }}
        locations={theme.scrim.photoHeader.locations}
        pointerEvents="none"
        start={{ x: 0.5, y: 0 }}
        style={[
          styles.heroScrim,
          {
            height: insets.top + theme.size.topbarHeight + theme.spacing[6],
          },
        ]}
        testID="market-hero-scrim"
      />
      {isReserved ? <CenterBadge label="예약중" /> : null}
      {isDone ? (
        <>
          <View pointerEvents="none" style={styles.doneOverlay} />
          <AppText
            pointerEvents="none"
            variant="display"
            tone="inverse"
            style={styles.doneHeroText}
          >
            나눔완료
          </AppText>
        </>
      ) : null}
      {photoCount > 1 ? (
        <View
          pointerEvents="none"
          style={styles.photoCounter}
          testID="market-photo-counter"
        >
          <AppText variant="caption" weight="semibold" tone="inverse">
            {`${Math.min(photoIndex, photoCount - 1) + 1} / ${photoCount}`}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}
