import { AppIcon } from "@/components/ui/app-icon";
import { RadioRow } from "@/components/ui/checkbox";
import { InfoBox } from "@/components/ui/info-box";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  AppText,
  ErrorState,
  ModalFormSection as Section,
  ModalFormTextInput as FormInput,
  MotionPressable,
  Skeleton,
  StepFormLayout,
} from "../../src/components/ui";
import { prayerApiErrorMessages } from "../../src/constants/apiErrorMessages";
import { theme } from "../../src/constants/theme";
import { getApiErrorMessage } from "../../src/lib/apiErrorMessage";
import {
  useCreatePrayerTopicApi,
  usePrayerCategories,
} from "../../src/hooks/usePrayers";
import { useStepForm } from "../../src/hooks/useStepForm";

// 익명이면 서버가 기도방·게시판에서 작성자를 "익명" 으로 가린다.
const visibilityOptions = [
  { key: "named", label: "이름 표시" },
  { key: "anonymous", label: "익명" },
] as const;

type FormValues = {
  title: string;
  content: string;
  visibility: (typeof visibilityOptions)[number]["key"];
};

/** 분류 고르기 → 내용 쓰기 → 이름 표시 고르고 등록. */
const STEP_HEADINGS = [
  "어떤 기도인가요?",
  "기도 내용을 적어주세요",
  "이름을 어떻게 보일까요?",
] as const;

/** 등록했다는 안내가 보일 만큼 기다렸다가 창을 닫는다. */
const LEAVE_DELAY_MS = 1200;

/** 노약자가 누르기 쉬운 큰 칸(본문 17 한 줄 + 위아래 여백). */
const CATEGORY_CELL_HEIGHT = 56;

export default function PrayerNewModal() {
  const router = useRouter();
  const { roomId = "" } = useLocalSearchParams<{ roomId: string }>();
  const createTopicApi = useCreatePrayerTopicApi();
  const categoriesQuery = usePrayerCategories();
  const categories = categoriesQuery.data ?? [];
  const [pickedCategoryId, setPickedCategoryId] = useState<number | null>(null);
  // 고르기 전에는 불러온 첫 카테고리가 선택된 것으로 보이고, 그대로 전송된다.
  const selectedCategoryId =
    categories.find((c) => c.id === pickedCategoryId)?.id ?? categories[0]?.id;

  const [values, setValues] = useState<FormValues>({
    title: "",
    content: "",
    visibility: "named",
  });
  const [error, setError] = useState<string>();
  /** 제목·내용 글자 수 오류. 그 입력칸 바로 아래에 보인다. */
  const [fieldError, setFieldError] = useState<{
    field: "title" | "content";
    message: string;
  }>();

  const isSubmitting = createTopicApi.isPending;

  /** 등록이 끝났다. 짧은 안내를 보이는 동안이라 다시 누르거나 닫기 확인을 띄우지 않는다. */
  const [done, setDone] = useState(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
    },
    [],
  );

  const isDirty =
    !done &&
    (pickedCategoryId !== null ||
      values.title.trim().length > 0 ||
      values.content.trim().length > 0 ||
      values.visibility !== "named");

  const form = useStepForm({
    total: STEP_HEADINGS.length,
    isDirty,
    busy: isSubmitting,
    onStepChange: () => {
      setError(undefined);
      setFieldError(undefined);
    },
  });

  /** 그 단계 입력만 확인한다. 문제가 있으면 문구(입력칸 오류면 `field`)를, 없으면 undefined. */
  const validateStep = (
    step: number,
  ): { field?: "title" | "content"; message: string } | undefined => {
    if (step === 0 && selectedCategoryId == null) {
      void categoriesQuery.refetch();
      return {
        message: "카테고리를 불러오지 못했어요. 잠시 후 다시 시도해주세요.",
      };
    }
    if (step === 1) {
      if (values.title.trim().length < 2) {
        return {
          field: "title",
          message: "기도제목 제목을 2자 이상 입력해주세요.",
        };
      }
      if (values.content.trim().length < 5) {
        return {
          field: "content",
          message: "기도 내용을 5자 이상 입력해주세요.",
        };
      }
    }
    return undefined;
  };

  const onNext = () => {
    const invalid = validateStep(form.step);
    if (invalid?.field) {
      setFieldError({ field: invalid.field, message: invalid.message });
      return;
    }
    if (invalid) {
      setError(invalid.message);
      return;
    }
    form.next();
  };

  const onSubmit = () => {
    setError(undefined);
    // 앞 단계에서 확인했지만, 그사이 목록을 다시 받아 비었을 수도 있어 한 번 더 본다.
    // 이때는 앞 단계 입력칸이 화면에 없으니 버튼 위 문구로 알린다.
    const invalid = validateStep(0) ?? validateStep(1);
    if (invalid || selectedCategoryId == null) {
      setError(invalid?.message);
      return;
    }
    const categoryId = selectedCategoryId;

    const onComplete = () => {
      setDone(true);
      // 안내를 잠깐 보인 뒤 닫는다.
      leaveTimer.current = setTimeout(leaveAfterDone, LEAVE_DELAY_MS);
    };

    const leaveAfterDone = () => {
      form.leave(() => {
        if (roomId) {
          router.replace({
            pathname: "/prayer/[id]",
            params: { id: roomId },
          });
        } else {
          router.back();
        }
      });
    };

    const onError = (submitError: unknown) => {
      setError(
        getApiErrorMessage(
          submitError,
          prayerApiErrorMessages,
          "기도제목을 등록하지 못했어요.",
        ),
      );
    };

    createTopicApi.mutate(
      {
        categoryId,
        title: values.title.trim(),
        content: values.content.trim(),
        anonymous: values.visibility === "anonymous",
      },
      {
        onSuccess: onComplete,
        onError,
      },
    );
  };

  return (
    <StepFormLayout
      form={form}
      title="기도제목 등록"
      heading={STEP_HEADINGS[form.step]}
      submitLabel="기도제목 등록"
      onNext={onNext}
      onSubmit={onSubmit}
      loading={isSubmitting}
      doneMessage={done ? "기도제목을 등록했어요" : undefined}
      error={error}
      testID="prayer-form-screen"
      headerTestID="prayer-form-header"
      submitTestID="prayer-new"
    >
      {form.step === 0 ? (
        <View style={styles.categoryArea}>
          {categoriesQuery.isPending ? (
            <View
              style={styles.categoryGrid}
              testID="prayer-form-categories-loading"
            >
              {[0, 1, 2, 3].map((index) => (
                <Skeleton
                  key={index}
                  width="48%"
                  height={CATEGORY_CELL_HEIGHT}
                  radius={theme.radius.md}
                />
              ))}
            </View>
          ) : null}
          {!categoriesQuery.isPending && categories.length === 0 ? (
            <ErrorState
              size="section"
              error={categoriesQuery.error}
              onRetry={() => void categoriesQuery.refetch()}
              testID="prayer-form-categories-error"
            />
          ) : null}
          <View style={styles.categoryGrid}>
            {categories.map((category) => {
              const selected = category.id === selectedCategoryId;
              return (
                <MotionPressable
                  key={category.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setError(undefined);
                    setPickedCategoryId(category.id);
                  }}
                  style={[
                    styles.categoryCell,
                    selected ? styles.categoryCellOn : null,
                  ]}
                  testID={`prayer-form-category-${category.id}`}
                >
                  {selected ? (
                    <AppIcon
                      name="check"
                      size={20}
                      color={theme.colors.onPrimary}
                    />
                  ) : null}
                  <AppText
                    variant="body"
                    weight="semibold"
                    tone={selected ? "inverse" : "primary"}
                    numberOfLines={1}
                  >
                    {category.categoryName}
                  </AppText>
                </MotionPressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {form.step === 1 ? (
        <>
          <Section
            card
            label="제목"
            required
            hint={`${values.title.length}/30`}
          >
            <FormInput
              accessibilityLabel="기도제목 제목"
              style={styles.cardField}
              value={values.title}
              onChangeText={(title) => {
                setError(undefined);
                if (fieldError?.field === "title") setFieldError(undefined);
                setValues((current) => ({ ...current, title }));
              }}
              maxLength={30}
              placeholder="기도제목 제목을 입력해주세요 (2~30자)"
              error={
                fieldError?.field === "title" ? fieldError.message : undefined
              }
            />
          </Section>

          <Section
            card
            label="기도 내용"
            required
            hint={`${values.content.length}/500`}
          >
            <FormInput
              accessibilityLabel="기도 내용"
              style={styles.cardField}
              multiline
              value={values.content}
              onChangeText={(content) => {
                setError(undefined);
                if (fieldError?.field === "content") setFieldError(undefined);
                setValues((current) => ({ ...current, content }));
              }}
              maxLength={500}
              placeholder="함께 기도받고 싶은 내용을 자세히 적어주세요 (5자 이상)"
              error={
                fieldError?.field === "content" ? fieldError.message : undefined
              }
              textAlignVertical="top"
            />
          </Section>
        </>
      ) : null}

      {form.step === 2 ? (
        <>
          <Section card label="작성자 표시" required>
            <View style={styles.optionList}>
              {visibilityOptions.map((option) => (
                <RadioRow
                  key={option.key}
                  label={option.label}
                  selected={values.visibility === option.key}
                  onPress={() => {
                    setError(undefined);
                    setValues((current) => ({
                      ...current,
                      visibility: option.key,
                    }));
                  }}
                  testID={`prayer-form-visibility-${option.key}`}
                />
              ))}
            </View>
          </Section>
          <InfoBox
            description="작성한 기도제목은 중보기도팀이 검토한 뒤 기도방에 올라가요."
            style={styles.infoBox}
          />
        </>
      ) : null}
    </StepFormLayout>
  );
}

const styles = StyleSheet.create({
  categoryArea: {
    marginHorizontal: theme.layout.screenX,
    gap: theme.spacing[3],
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: theme.spacing[3],
  },
  categoryCell: {
    width: "48%",
    minHeight: CATEGORY_CELL_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing[2],
    paddingHorizontal: theme.spacing[3],
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  // 고른 칸은 파랑 꽉 참 + 흰 글자 + 체크로 확실히 구분한다.
  categoryCellOn: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary,
  },
  optionList: { gap: theme.spacing[2] },
  cardField: { marginHorizontal: 0 },
  infoBox: {
    marginHorizontal: theme.layout.screenX,
  },
});
