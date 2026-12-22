import { BlurTargetView } from "expo-blur";
import { useRouter } from "expo-router";
import { useMemo, useState, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { Screen } from "../../src/components/layout/Screen";
import { FaqItem } from "../../src/components/mypage/FaqItem";
import {
  AppText,
  Card,
  Empty,
  ErrorState,
  FadeInList,
  FilterChips,
  ListSkeleton,
  GlassTopBar,
  useGlassTopBarScroll,
} from "../../src/components/ui";
import { theme } from "../../src/constants/theme";
import { useFaqs } from "../../src/hooks/useSiteContent";
import { PageScrollView } from "../../src/components/ui/no-scroll-edge";
import { isQueryOffline } from "../../src/lib/queryState";

export default function FaqScreen() {
  const router = useRouter();
  const faqQuery = useFaqs();
  const { data: faqCategories, refetch } = faqQuery;
  const offline = isQueryOffline(faqQuery);

  const [selectedCategory, setSelectedCategory] = useState("전체");

  const categories = useMemo(() => {
    if (faqCategories && faqCategories.length > 0) {
      return ["전체", ...faqCategories.map((c) => c.name)];
    }
    return [];
  }, [faqCategories]);

  const activeFaqs = useMemo(() => {
    if (!faqCategories || faqCategories.length === 0) {
      return [];
    }
    if (selectedCategory === "전체") {
      return faqCategories.flatMap((c) => c.faqs);
    }
    return faqCategories.find((c) => c.name === selectedCategory)?.faqs ?? [];
  }, [faqCategories, selectedCategory]);

  const isTotalEmpty = !faqCategories || faqCategories.length === 0;
  const blurTarget = useRef<View | null>(null);
  const glass = useGlassTopBarScroll();

  return (
    <Screen scroll={false} padded={false} applyTopInset={false}>
      <View style={styles.root}>
        {faqQuery.isPending && !offline ? (
          <View style={[styles.root, glass.belowBarStyle]}>
            <ListSkeleton rows={5} thumbnail={false} />
          </View>
        ) : offline || (faqQuery.isError && !faqCategories) ? (
          <View style={[styles.root, glass.belowBarStyle]}>
            <ErrorState
              message="자주 묻는 질문을 불러오지 못했어요. 다시 시도해주세요."
              error={faqQuery.error}
              onRetry={() => void refetch()}
            />
          </View>
        ) : isTotalEmpty ? (
          // 질문이 없을 때는 문의 안내를 빈 화면 설명에 담아 막다른 길을 없앤다(따로 놀던 문의 카드는 숨김).
          <View style={[styles.root, glass.belowBarStyle]}>
            <Empty
              icon="help-outline"
              title="아직 올라온 질문이 없어요"
              description="궁금한 점은 교회 사무실에 물어봐주세요."
              testID="faq-empty"
            />
          </View>
        ) : (
          <BlurTargetView ref={blurTarget} style={styles.root}>
            <PageScrollView
              {...glass.scrollProps}
              contentContainerStyle={[styles.body, glass.contentStyle]}
            >
              {categories.length > 0 ? (
                <FilterChips
                  items={categories.map((category) => ({
                    key: category,
                    label: category,
                  }))}
                  active={selectedCategory}
                  onChange={setSelectedCategory}
                  style={styles.chipsScroll}
                  testIDPrefix="faq-category"
                />
              ) : null}

              {activeFaqs.length === 0 ? (
                <Empty
                  icon="help-outline"
                  title="등록된 질문이 없어요"
                  description="이 카테고리에는 아직 질문이 없어요."
                />
              ) : (
                <FadeInList>
                  {activeFaqs.map((faq) => (
                    <FaqItem
                      key={`${faq.id}-${faq.question}`}
                      question={faq.question}
                      answer={faq.answer}
                      style={styles.faqRow}
                    />
                  ))}
                </FadeInList>
              )}

              {/* 문의 연락처는 서버·설정에 없어 교회 사무실 안내 글만 둔다. */}
              <Card
                variant="view"
                style={styles.contactCard}
                testID="faq-contact"
              >
                <AppText variant="body" weight="semibold">
                  찾는 답이 없나요?
                </AppText>
                <AppText variant="label" tone="muted">
                  궁금한 점은 교회 사무실에 물어봐주세요.
                </AppText>
              </Card>
            </PageScrollView>
          </BlurTargetView>
        )}
        <GlassTopBar
          title="자주 묻는 질문"
          back
          onBack={() => router.back()}
          blurTarget={blurTarget}
          testID="faq-top-bar"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  body: {
    flexGrow: 1,
    paddingBottom: theme.spacing["8"],
  },
  chipsScroll: {
    flexGrow: 0,
    flexShrink: 0,
    paddingTop: theme.spacing["2"],
    paddingBottom: theme.spacing["3"],
  },
  faqRow: {
    marginHorizontal: theme.layout.screenX,
  },
  contactCard: {
    marginTop: theme.spacing["6"],
    marginHorizontal: theme.layout.screenX,
    gap: theme.spacing["1"],
  },
});
