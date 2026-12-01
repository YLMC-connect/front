import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { Screen } from "../../src/components/layout/Screen";
import { Radio } from "../../src/components/ui/checkbox";
import { AppText, TopBar } from "../../src/components/ui";
import { theme } from "../../src/constants/theme";
import {
  FONT_SIZE_OPTIONS,
  useFontSizeStore,
} from "../../src/store/fontSizeStore";

const SAMPLE = "오늘도 말씀 안에서 평안하세요.";

export default function FontSizeScreen() {
  const router = useRouter();
  const level = useFontSizeStore((state) => state.level);
  const setLevel = useFontSizeStore((state) => state.setLevel);
  const body = theme.typography.body;

  return (
    <Screen scroll={false} padded={false} testID="screen-font-size">
      <TopBar title="글씨 크기" back onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.body}>
        <AppText variant="label" tone="muted">
          앱의 글씨 크기를 고를 수 있어요. 아이폰 설정의 글씨 크기와 함께
          적용돼요.
        </AppText>

        <View accessibilityRole="radiogroup" style={styles.options}>
          {FONT_SIZE_OPTIONS.map((option) => {
            const selected = option.key === level;
            return (
              <View
                key={option.key}
                style={[styles.option, selected && styles.optionSelected]}
              >
                <Radio
                  checked={selected}
                  onChange={() => setLevel(option.key)}
                  accessibilityLabel={`글씨 크기 ${option.label}`}
                  testID={`font-size-${option.key}`}
                  style={styles.radioRow}
                  label={
                    <View style={styles.optionText}>
                      <AppText variant="body" weight="semibold">
                        {option.label}
                      </AppText>
                      {/* 미리보기는 그 단계 크기 그대로 보여 준다(지금 설정을 겹쳐 곱하지 않는다). */}
                      <AppText
                        scaleWithSetting={false}
                        style={{
                          fontSize: Math.round(body.fontSize * option.scale),
                          lineHeight: Math.round(
                            body.lineHeight * option.scale,
                          ),
                        }}
                      >
                        {SAMPLE}
                      </AppText>
                    </View>
                  }
                />
              </View>
            );
          })}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    padding: theme.layout.screenX,
    gap: theme.spacing[4],
  },
  options: {
    gap: theme.spacing[3],
  },
  option: {
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  optionSelected: {
    borderColor: theme.colors.primary,
  },
  radioRow: {
    padding: theme.spacing[4],
  },
  optionText: {
    gap: theme.spacing[2],
  },
});
