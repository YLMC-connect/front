import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/text";
import {
  ErrorState,
  ModalFormSection as Section,
  ModalFormTextInput as FormInput,
  MotionPressable,
  Skeleton,
  StepFieldAnchor,
  StepFormLayout,
} from "../../src/components/ui";
import { RadioRow } from "../../src/components/ui/checkbox";
import { InfoBox } from "../../src/components/ui/info-box";
import { PhotoTile } from "../../src/components/ui/photo-tile";
import { theme } from "../../src/constants/theme";
import {
  useCreateMarketPost,
  useMarketCategories,
  useMarketDetail,
  useUpdateMarketPost,
} from "../../src/hooks/useMarket";
import { useStepForm } from "../../src/hooks/useStepForm";
import { getApiErrorMessage } from "../../src/lib/apiErrorMessage";
import { prepareImageForUpload } from "../../src/lib/resizeImage";
import type { MarketDetail, MarketInput } from "../../src/types/market";

const conditions = ["새것", "사용감 있음", "파손 있음"] as const;
const MAX_IMAGES = 5;
/** 사진·제목 → 카테고리·물품 상태 → 수령 장소·설명. */
const STEP_HEADINGS = [
  "사진과 제목을 넣어주세요",
  "어떤 물건인가요?",
  "어디서 받아 가나요?",
] as const;
/** 32 칩 + 위아래 6 → 누르는 곳 44. */
const CHIP_HIT_SLOP = { top: 6, bottom: 6 };

const emptyValues: MarketInput = {
  images: [],
  // 카테고리는 서버 목록에서 사용자가 고른다
  category: "",
  title: "",
  condition: "사용감 있음",
  description: "",
  location: "",
};

/** 수정할 글의 상세 응답을 입력값으로 바꾼다. */
function valuesFromDetail(detail: MarketDetail): MarketInput {
  return {
    images: detail.images ?? [],
    category: detail.categoryCode,
    title: detail.title,
    condition: detail.conditionLabel || emptyValues.condition,
    description: detail.content,
    location: detail.location ?? "",
  };
}

export default function MarketNewModal() {
  const params = useLocalSearchParams<{ id?: string }>();
  // 수정 여부는 id 로 정하고, 글 내용은 서버의 상세로 채운다
  const editId = params.id;
  const detailQuery = useMarketDetail(editId ?? "");

  if (!editId) return <MarketForm />;

  // 상세가 도착한 뒤에 폼을 채워 그린다. 그동안 같은 틀 안에 자리만 보인다(빈 칸을 먼저 보이지 않는다).
  if (!detailQuery.data) {
    return (
      <MarketEditLoading
        error={detailQuery.isError ? detailQuery.error : undefined}
        onRetry={() => void detailQuery.refetch()}
      />
    );
  }

  return <MarketForm key={editId} editId={editId} detail={detailQuery.data} />;
}

/** 수정할 글을 받는 동안: 폼과 같은 상단바·진행 막대·제목 아래에 입력 칸 자리(Skeleton)를 보인다. */
function MarketEditLoading({
  error,
  onRetry,
}: {
  error?: unknown;
  onRetry: () => void;
}) {
  const form = useStepForm({ total: STEP_HEADINGS.length, isDirty: false });
  return (
    <StepFormLayout
      form={form}
      title="나눔 수정"
      heading={STEP_HEADINGS[0]}
      submitLabel="저장하기"
      onNext={() => undefined}
      onSubmit={() => undefined}
      loading
      testID="market-form-screen"
      headerTestID="market-form-header"
      submitTestID="market-new"
    >
      {error ? (
        <ErrorState
          message="나눔 글을 불러오지 못했어요. 다시 시도해주세요."
          error={error}
          onRetry={onRetry}
        />
      ) : (
        <View
          accessibilityLabel="나눔 글을 불러오는 중"
          style={styles.loadingFields}
          testID="market-form-loading"
        >
          <Skeleton height={160} radius={theme.radius.md} />
          <Skeleton height={104} radius={theme.radius.md} />
        </View>
      )}
    </StepFormLayout>
  );
}

type FieldKey = "title" | "location" | "description";

function MarketForm({
  editId,
  detail,
}: {
  editId?: string;
  detail?: MarketDetail;
}) {
  const router = useRouter();
  const isEdit = Boolean(editId);
  const categoriesQuery = useMarketCategories();
  const categories = categoriesQuery.data ?? [];
  // 처음 받은 상세만 쓴다. 다시 불러와도 입력 중인 내용을 덮지 않게 한다
  const [initialValues] = useState<MarketInput>(() =>
    detail ? valuesFromDetail(detail) : emptyValues,
  );
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState<string>();
  /** 입력칸 오류. 그 칸 바로 아래에 보이고, 칸이 화면 밖이면 그 칸으로 옮긴다. */
  const [fieldError, setFieldError] = useState<{
    field: FieldKey;
    message: string;
  }>();
  const errorFor = (field: FieldKey) =>
    fieldError?.field === field ? fieldError.message : undefined;
  const createPost = useCreateMarketPost();
  const updatePost = useUpdateMarketPost(editId ?? "");
  const isPending = createPost.isPending || updatePost.isPending;
  const isDirty = JSON.stringify(values) !== JSON.stringify(initialValues);
  const form = useStepForm({
    total: STEP_HEADINGS.length,
    isDirty,
    busy: isPending,
    onStepChange: () => {
      setError(undefined);
      setFieldError(undefined);
    },
  });

  const update = <Key extends keyof MarketInput>(
    key: Key,
    value: MarketInput[Key],
  ) => {
    setError(undefined);
    if (key === fieldError?.field) setFieldError(undefined);
    setValues((current) => ({ ...current, [key]: value }));
  };

  const setImages = (images: string[]) => {
    // 고르자마자 업로드용 축소를 시작해 등록 시 기다리지 않게 한다(서버 사진은 제외)
    images
      .filter((uri) => !/^https?:/.test(uri))
      .forEach(prepareImageForUpload);
    update("images", images);
  };

  const canAddImage = values.images.length < MAX_IMAGES;

  const pickImages = async () => {
    if (!canAddImage) return;

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "사진 접근 권한이 필요해요",
        "사진을 첨부하려면 갤러리 접근을 허용해주세요.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsMultipleSelection: true,
      mediaTypes: ["images"],
      // quality 는 기본값(1)으로 둔다. 압축은 업로드 직전 resizeImageForUpload 가 한 번만 한다
      selectionLimit: Math.max(1, MAX_IMAGES - values.images.length),
    });

    if (result.canceled) return;

    const selected = result.assets.map((asset) => asset.uri).filter(Boolean);
    setImages([...values.images, ...selected].slice(0, MAX_IMAGES));
  };

  /**
   * 그 단계 입력만 확인한다(등록 서비스의 검사와 같은 기준). 문제가 있으면 문구(입력칸 오류면 `field`)를,
   * 없으면 undefined.
   */
  const validateStep = (
    step: number,
  ): { field?: FieldKey; message: string } | undefined => {
    if (step === 0) {
      if (values.images.length < 1) {
        return { message: "사진을 1장 이상 추가해주세요." };
      }
      const title = values.title.trim();
      if (isEdit ? !title : title.length < 2) {
        return {
          field: "title",
          message: isEdit
            ? "제목은 1~50자로 입력해주세요."
            : "제목은 2~30자로 입력해주세요.",
        };
      }
    }
    if (step === 1 && !values.category) {
      return { message: "카테고리를 골라주세요." };
    }
    if (step === 2) {
      if (!values.location.trim()) {
        return { field: "location", message: "수령 장소를 입력해주세요." };
      }
      const length = values.description.trim().length;
      if (length < 5 || length > 500) {
        return {
          field: "description",
          message: "상세 설명은 5~500자로 입력해주세요.",
        };
      }
    }
    return undefined;
  };

  /** 문제가 있으면 알맞은 자리에 알리고 false. */
  const checkStep = () => {
    const invalid = validateStep(form.step);
    if (!invalid) return true;
    if (invalid.field) {
      setFieldError({ field: invalid.field, message: invalid.message });
    } else {
      setError(invalid.message);
    }
    return false;
  };

  const onNext = () => {
    if (checkStep()) form.next();
  };

  const submit = async () => {
    setError(undefined);
    if (!checkStep()) return;
    try {
      if (editId) {
        await updatePost.mutateAsync({
          title: values.title,
          description: values.description,
          category: values.category,
          condition: values.condition,
          location: values.location,
          images: values.images,
          existingImages: detail?.imageItems ?? [],
        });
        // 수정은 상세 위에 뜬 모달이라 닫기만 한다. 탭·마이페이지 어느 스택에서 열었든 그 상세로 돌아간다.
        form.leave(() => router.back());
      } else {
        const created = await createPost.mutateAsync(values);
        // 소모임 개설과 같다: 창을 닫고 목록 위에 상세를 쌓아야 뒤로가기가 목록으로 간다
        form.leave(() => {
          router.back();
          router.push(`/market/${created.id}`);
        });
      }
    } catch (submitError) {
      setError(
        getApiErrorMessage(
          submitError,
          {},
          isEdit ? "나눔을 수정하지 못했어요." : "나눔을 등록하지 못했어요.",
        ),
      );
    }
  };

  return (
    <StepFormLayout
      form={form}
      title={isEdit ? "나눔 수정" : "나눔 등록"}
      heading={STEP_HEADINGS[form.step]}
      submitLabel={isEdit ? "저장하기" : "나눔 등록"}
      onNext={onNext}
      onSubmit={submit}
      loading={isPending}
      error={error}
      testID="market-form-screen"
      headerTestID="market-form-header"
      submitTestID="market-new"
    >
      {form.step === 0 ? (
        <>
          <Section
            card
            label="사진"
            required
            hint={`사진 ${values.images.length}/${MAX_IMAGES}`}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.photoRow}
              testID="market-photo-row"
            >
              {canAddImage ? (
                <PhotoTile
                  variant="add"
                  onPress={pickImages}
                  testID="market-photo-add"
                />
              ) : null}
              {values.images.map((uri, index) => (
                <PhotoTile
                  key={uri}
                  variant="photo"
                  uri={uri}
                  index={index}
                  cover={index === 0}
                  onRemove={() =>
                    setImages(values.images.filter((item) => item !== uri))
                  }
                  testID={`market-photo-${index}`}
                />
              ))}
            </ScrollView>
          </Section>

          <Section
            card
            label="제목"
            required
            hint={`${values.title.length}/30`}
          >
            <FormInput
              style={styles.cardField}
              accessibilityLabel="나눔 제목"
              value={values.title}
              onChangeText={(title) => update("title", title)}
              maxLength={30}
              placeholder="제목을 입력해주세요 (최대 30자)"
              error={errorFor("title")}
            />
          </Section>
        </>
      ) : null}

      {form.step === 1 ? (
        <>
          <Section card label="카테고리" required>
            {categoriesQuery.isPending ? (
              <View
                style={styles.chips}
                testID="market-form-categories-loading"
              >
                {[72, 88, 64].map((width) => (
                  <Skeleton
                    key={width}
                    width={width}
                    height={32}
                    radius={theme.radius.full}
                  />
                ))}
              </View>
            ) : null}
            {categoriesQuery.isError && categories.length === 0 ? (
              <ErrorState
                size="section"
                error={categoriesQuery.error}
                onRetry={() => void categoriesQuery.refetch()}
                testID="market-form-categories-error"
              />
            ) : null}
            <View style={styles.chips} testID="market-form-categories">
              {categories.map((category) => {
                const selected = values.category === category.code;
                return (
                  <MotionPressable
                    key={category.code}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    hitSlop={CHIP_HIT_SLOP}
                    onPress={() => update("category", category.code)}
                    style={[styles.chip, selected ? styles.chipOn : null]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selected ? styles.chipTextOn : null,
                      ]}
                    >
                      {category.name}
                    </Text>
                  </MotionPressable>
                );
              })}
            </View>
          </Section>

          <Section card label="물품 상태" required>
            <View style={styles.conditionList}>
              {conditions.map((condition) => (
                <RadioRow
                  key={condition}
                  label={condition}
                  selected={values.condition === condition}
                  onPress={() => update("condition", condition)}
                />
              ))}
            </View>
          </Section>
        </>
      ) : null}

      {form.step === 2 ? (
        <>
          <StepFieldAnchor
            attention={errorFor("location") ? fieldError : undefined}
          >
            <Section card label="수령 장소" required>
              <FormInput
                style={styles.cardField}
                accessibilityLabel="나눔 수령 장소"
                value={values.location}
                onChangeText={(location) => update("location", location)}
                placeholder="예: 교회 1층 로비"
                error={errorFor("location")}
              />
            </Section>
          </StepFieldAnchor>

          <StepFieldAnchor
            attention={errorFor("description") ? fieldError : undefined}
          >
            <Section
              card
              label="상세 설명"
              required
              hint={`${values.description.length}/500`}
            >
              <FormInput
                style={styles.cardField}
                accessibilityLabel="나눔 상세 설명"
                multiline
                value={values.description}
                onChangeText={(description) =>
                  update("description", description)
                }
                maxLength={500}
                placeholder="물품 상태, 수령 방법, 일정 등을 자세히 적어주세요"
                error={errorFor("description")}
                textAlignVertical="top"
              />
            </Section>
          </StepFieldAnchor>

          <InfoBox
            tone="info"
            description="직거래 시 안전한 장소(교회 로비 등)에서 만나주세요."
            style={styles.infoBox}
          />
        </>
      ) : null}
    </StepFormLayout>
  );
}

const styles = StyleSheet.create({
  cardField: { marginHorizontal: 0 },
  loadingFields: {
    paddingHorizontal: theme.layout.screenX,
    gap: theme.spacing[4],
  },
  photoRow: {
    gap: theme.spacing[2],
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: theme.spacing[2],
    // 위아래로 늘린 누르는 곳(6)이 윗줄과 겹치지 않게 줄 간격을 12로 둔다.
    rowGap: theme.spacing[3],
  },
  // 입력 화면 칩: 높이 32, 안쪽 0×16, 12/600, radius-full, 흰 카드 위 회색(surface-subtle).
  chip: {
    minHeight: theme.size.chipHeight,
    justifyContent: "center",
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: "transparent",
    paddingHorizontal: theme.spacing[4],
  },
  chipOn: {
    backgroundColor: theme.colors.primarySubtle,
    borderColor: theme.colors.primarySubtle,
  },
  chipText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
    fontWeight: theme.fontWeight.semibold,
  },
  chipTextOn: {
    color: theme.colors.primaryStrong,
    fontWeight: theme.fontWeight.bold,
  },
  conditionList: {
    gap: theme.spacing[2],
  },
  infoBox: {
    marginHorizontal: theme.layout.screenX,
  },
});
