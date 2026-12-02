import { AppIcon } from "@/components/ui/app-icon";
import { InfoBox } from "@/components/ui/info-box";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableWithoutFeedback,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Text } from "@/components/ui/text";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AppText,
  ConfirmDialog,
  ErrorState,
  FloatingBottomBar,
  ModalFormSection as Section,
  ModalFormTextInput as FormInput,
  MotionPressable,
  TopBar,
} from "../../src/components/ui";
import { theme } from "../../src/constants/theme";
import {
  useCreateGroup,
  useGroupCategories,
  useGroupDetail,
  useUpdateGroup,
} from "../../src/hooks/useGroups";
import {
  FALLBACK_GROUP_CATEGORIES,
  groupCategoryName,
} from "../../src/services/groupMapper";
import type { GroupDetail, GroupInput } from "../../src/types/group";

const SCHEDULE_PRESETS = [
  "매주 토요일",
  "매주 주일",
  "격주 토요일",
  "평일 저녁",
] as const;
const LOCATION_PRESETS = ["교회", "온라인 (Zoom)", "외부 모임"] as const;
const toChipItems = (labels: readonly string[]) =>
  labels.map((label) => ({ key: label, label }));
const SCHEDULE_PRESET_ITEMS = toChipItems(SCHEDULE_PRESETS);
const LOCATION_PRESET_ITEMS = toChipItems(LOCATION_PRESETS);

const CAPACITY_PRESETS = [4, 8, 12, 20] as const;
const CAPACITY_PRESET_ITEMS = CAPACITY_PRESETS.map((preset) => ({
  key: String(preset),
  label: `${preset}명`,
}));

/**
 * 입력 카드 안 고르기 칩: 회색(surface-subtle) 알약, 고르면 primary-subtle + primary-strong.
 * 기본은 한 줄로 두고 넘치면 가로로 민다. `wrap` 이면 여러 줄로 감싸 모든 칩이 보이게 한다(카테고리처럼 개수가 서버에 따라 달라지는 목록).
 * 고른 값이 목록에 없으면(직접 입력한 정원) 아무 칩도 칠하지 않는다.
 */
function ChoiceChips<T extends string>({
  items,
  active,
  onChange,
  style,
  testIDPrefix,
  wrap = false,
}: {
  items: readonly { key: T; label: string }[];
  active: string;
  onChange: (key: T) => void;
  style?: StyleProp<ViewStyle>;
  testIDPrefix: string;
  wrap?: boolean;
}) {
  const chips = items.map((item) => {
    const selected = item.key === active;
    return (
      <MotionPressable
        key={item.key}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        hitSlop={CHIP_HIT_SLOP}
        onPress={() => {
          if (!selected) onChange(item.key);
        }}
        style={[styles.chip, selected ? styles.chipOn : null]}
        testID={`${testIDPrefix}-${item.key}`}
      >
        <Text style={[styles.chipText, selected ? styles.chipTextOn : null]}>
          {item.label}
        </Text>
      </MotionPressable>
    );
  });
  if (wrap) {
    return (
      <View style={[styles.chipWrap, style]} testID={`${testIDPrefix}-wrap`}>
        {chips}
      </View>
    );
  }
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.chipScroll, style]}
      contentContainerStyle={styles.chipRow}
      testID={`${testIDPrefix}-scroll`}
    >
      {chips}
    </ScrollView>
  );
}

/** 32 칩 + 위아래 6 → 누르는 곳 44. */
const CHIP_HIT_SLOP = { top: 6, bottom: 6 };

const emptyValues: GroupInput = {
  category: "OTHER",
  name: "",
  description: "",
  maxMembers: 10,
  schedule: "",
  location: "",
  requiresApproval: false,
};

function toGroupInput(detail: GroupDetail): GroupInput {
  return {
    category: detail.category || emptyValues.category,
    name: detail.name,
    description: detail.description,
    maxMembers: detail.maxMembers,
    schedule: detail.schedule,
    location: detail.location,
    requiresApproval: detail.requiresApproval,
  };
}

export default function GroupNewModal() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string;
    kind?: string;
  }>();
  const existingDetail = useGroupDetail(params.id ?? "");
  const kind = params.kind === "service" ? "service" : "group";

  if (!params.id) {
    return <GroupForm isEdit={false} initialValues={emptyValues} kind={kind} />;
  }

  // 실제 수정은 소모임 정보가 도착한 뒤에 폼을 채워 그린다.
  if (!existingDetail.data) {
    return (
      <View style={styles.root} testID="group-form-screen">
        <TopBar
          title="소모임 수정"
          close
          onBack={() => router.back()}
          testID="group-form-header"
        />
        {existingDetail.isError ? (
          <ErrorState
            message="소모임 정보를 다시 불러와주세요."
            onRetry={() => void existingDetail.refetch()}
          />
        ) : (
          <ActivityIndicator
            accessibilityLabel="소모임 정보를 불러오는 중"
            color={theme.colors.primary}
            style={styles.loading}
          />
        )}
      </View>
    );
  }

  return (
    <GroupForm
      key={params.id}
      groupId={params.id}
      isEdit
      initialValues={toGroupInput(existingDetail.data)}
    />
  );
}

function GroupForm({
  groupId,
  isEdit,
  initialValues,
  kind = "group",
}: {
  groupId?: string;
  isEdit: boolean;
  initialValues: GroupInput;
  kind?: "group" | "service";
}) {
  const kindLabel = kind === "service" ? "봉사" : "소모임";
  const router = useRouter();
  const createGroup = useCreateGroup();
  const updateGroupMutation = useUpdateGroup(groupId ?? "");
  const isPending = createGroup.isPending || updateGroupMutation.isPending;

  const [values, setValues] = useState(initialValues);
  const categoriesQuery = useGroupCategories();
  // 서버 목록을 받기 전이나 받지 못했을 때는 기본 카테고리로 고르게 한다.
  const categoryOptions = categoriesQuery.data?.length
    ? categoriesQuery.data
    : FALLBACK_GROUP_CATEGORIES;
  const categoryItems = categoryOptions.map((category) => ({
    key: category.code,
    label: category.name,
  }));
  const categoryInList = categoryItems.some(
    (item) => item.key === values.category,
  );
  // 새로 만들 때 앱 기본값(OTHER)이 서버 목록에 없으면 서버의 "기타"(없으면 마지막 칸)를
  // 고른 것으로 본다. 목록에 없는 기본값을 칩으로 하나 더 붙이면 "기타"가 두 번 보인다.
  const defaultCategory =
    (
      categoryOptions.find((category) => category.name.trim() === "기타") ??
      categoryOptions[categoryOptions.length - 1]
    )?.code ?? values.category;
  // 아직 앱 기본값 그대로일 때만 바꾼다. 사람이 직접 고른 값은 덮어쓰지 않는다.
  const usesAppDefault = !isEdit && values.category === emptyValues.category;
  const selectedCategory =
    usesAppDefault && !categoryInList ? defaultCategory : values.category;
  // 목록에 없는 값을 고른 상태(수정 중인 모임의 옛 카테고리, 서버 목록이 늦게 와 기본 칩에서 고른 값)면
  // 그 칩도 남겨 고른 상태가 보이게 한다.
  if (values.category && !categoryInList && !usesAppDefault) {
    categoryItems.push({
      key: values.category,
      label: groupCategoryName(values.category, categoryOptions),
    });
  }
  const [capacity, setCapacity] = useState(String(initialValues.maxMembers));
  const [error, setError] = useState<string>();
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  const isDirty = JSON.stringify(values) !== JSON.stringify(initialValues);

  const update = <Key extends keyof GroupInput>(
    key: Key,
    value: GroupInput[Key],
  ) => {
    setError(undefined);
    setValues((current) => ({ ...current, [key]: value }));
  };

  const changeCapacity = (delta: number) => {
    const current = Number(capacity) || values.maxMembers || 2;
    const next = Math.max(2, Math.min(100, current + delta));
    setCapacity(String(next));
    update("maxMembers", next);
  };

  const setCapacityPreset = (target: number) => {
    setCapacity(String(target));
    update("maxMembers", target);
  };

  const close = () => {
    if (isDirty) {
      setShowCloseConfirm(true);
      return;
    }
    router.back();
  };

  const submit = async () => {
    setError(undefined);
    try {
      if (groupId) {
        await updateGroupMutation.mutateAsync({
          name: values.name,
          description: values.description,
          category: values.category,
          maxMembers: values.maxMembers,
          schedule: values.schedule,
          location: values.location,
          requiresApproval: values.requiresApproval,
        });
        // 상세에서 연 수정 창이므로 닫으면 상세로 돌아간다
        router.back();
      } else {
        const created = await createGroup.mutateAsync({
          ...values,
          category: selectedCategory,
          kind,
        });
        // 창을 닫고 목록 위에 상세를 쌓아야 뒤로가기가 목록으로 간다
        router.back();
        router.push(`/group/${created.id}`);
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : isEdit
            ? "소모임을 수정하지 못했습니다."
            : kind === "service"
              ? "봉사를 개설하지 못했습니다."
              : "소모임을 개설하지 못했습니다.",
      );
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.root}
      testID="group-form-screen"
    >
      <TopBar
        title={isEdit ? "소모임 수정" : `${kindLabel} 개설`}
        close
        onBack={close}
        testID="group-form-header"
      />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.body}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View>
            <InfoBox
              description="비슷한 목적의 소모임이 이미 있다면 기존 소모임 참여를 먼저 고려해주세요."
              style={styles.infoBox}
            />

            <Section card label="카테고리" required>
              <ChoiceChips
                items={categoryItems}
                active={selectedCategory}
                onChange={(category) => update("category", category)}
                testIDPrefix="group-form-category"
                wrap
              />
            </Section>

            <Section
              card
              label="소모임명"
              required
              hint={`${values.name.length}/20`}
            >
              <FormInput
                style={styles.cardField}
                accessibilityLabel="소모임 이름"
                value={values.name}
                onChangeText={(name) => update("name", name)}
                maxLength={20}
                placeholder="소모임 이름을 입력해주세요 (최대 20자)"
              />
            </Section>

            <Section
              card
              label="설명"
              required
              hint={`${values.description.length}/200`}
            >
              <FormInput
                style={styles.cardField}
                accessibilityLabel="소모임 설명"
                multiline
                value={values.description}
                onChangeText={(description) =>
                  update("description", description)
                }
                maxLength={200}
                placeholder="어떤 소모임인지, 어떻게 모이는지 알려주세요"
                textAlignVertical="top"
              />
            </Section>

            <Section card label="최대인원" required hint="2~100명">
              <View style={styles.capacityStepperRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="정원 1명 감소"
                  disabled={Number(capacity) <= 2}
                  onPress={() => changeCapacity(-1)}
                  style={[
                    styles.stepperButton,
                    Number(capacity) <= 2 ? styles.stepperButtonDisabled : null,
                  ]}
                >
                  <AppIcon
                    name="remove"
                    size={18}
                    color={
                      Number(capacity) <= 2
                        ? theme.colors.textMuted
                        : theme.colors.text
                    }
                  />
                </Pressable>
                <View style={styles.capacityInputWrap}>
                  <FormInput
                    accessibilityLabel="소모임 최대인원"
                    keyboardType="number-pad"
                    value={capacity}
                    onChangeText={(text) => {
                      setCapacity(text);
                      update("maxMembers", Number(text) || 0);
                    }}
                    placeholder="숫자"
                    style={styles.capacityInput}
                  />
                  <Text style={styles.capacityUnit}>명</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="정원 1명 증가"
                  disabled={Number(capacity) >= 100}
                  onPress={() => changeCapacity(1)}
                  style={[
                    styles.stepperButton,
                    Number(capacity) >= 100
                      ? styles.stepperButtonDisabled
                      : null,
                  ]}
                >
                  <AppIcon
                    name="add"
                    size={18}
                    color={
                      Number(capacity) >= 100
                        ? theme.colors.textMuted
                        : theme.colors.text
                    }
                  />
                </Pressable>
              </View>

              <ChoiceChips
                items={CAPACITY_PRESET_ITEMS}
                active={String(values.maxMembers)}
                onChange={(preset) => setCapacityPreset(Number(preset))}
                style={styles.quickPresetScroll}
                testIDPrefix="group-form-capacity"
              />
            </Section>

            <Section card label="모임 일정">
              <FormInput
                style={styles.cardField}
                accessibilityLabel="모임 일정"
                value={values.schedule}
                onChangeText={(schedule) => update("schedule", schedule)}
                placeholder="예: 매주 토요일 오전 10시"
              />
              <ChoiceChips
                items={SCHEDULE_PRESET_ITEMS}
                active={values.schedule}
                onChange={(schedule) => update("schedule", schedule)}
                style={styles.quickPresetScroll}
                testIDPrefix="group-form-schedule"
              />
            </Section>

            <Section card label="모임 장소">
              <FormInput
                style={styles.cardField}
                accessibilityLabel="모임 장소"
                value={values.location}
                onChangeText={(location) => update("location", location)}
                placeholder="예: 교육관 2층"
              />
              <ChoiceChips
                items={LOCATION_PRESET_ITEMS}
                active={values.location}
                onChange={(location) => update("location", location)}
                style={styles.quickPresetScroll}
                testIDPrefix="group-form-location"
              />
            </Section>

            <Section card label="참여 방식">
              <Checkbox
                checked={values.requiresApproval}
                onChange={(next) => update("requiresApproval", next)}
                accessibilityLabel="가입 승인 받기. 소모임장이 가입 신청을 승인해야 참여돼요."
                testID="group-form-requires-approval"
                label={
                  <>
                    <AppText variant="body" weight="semibold">
                      가입 승인 받기
                    </AppText>
                    <AppText variant="label" tone="muted">
                      켜면 소모임장이 가입 신청을 승인해야 참여돼요.
                    </AppText>
                  </>
                }
              />
            </Section>

            {error ? (
              <Text accessibilityRole="alert" style={styles.errorText}>
                {error}
              </Text>
            ) : null}
          </View>
        </TouchableWithoutFeedback>
      </ScrollView>

      <FloatingBottomBar
        disabled={isPending}
        label={isEdit ? "변경사항 저장" : `${kindLabel} 개설`}
        loading={isPending}
        onPress={submit}
        testID="group-new"
      />

      <ConfirmDialog
        visible={showCloseConfirm}
        title="작성을 그만둘까요?"
        message="입력한 내용은 저장되지 않습니다."
        confirmText="나가기"
        danger
        onCancel={() => setShowCloseConfirm(false)}
        onConfirm={() => router.back()}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    paddingTop: theme.layout.screenX,
  },
  body: { paddingBottom: 112 },
  loading: { marginTop: 48 },
  capacityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: theme.layout.screenX,
  },
  capacityStepperRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cardField: { marginHorizontal: 0 },
  // 카드 안쪽 16 을 넘어 카드 가장자리까지 밀리게 좌우로 넓힌다.
  chipScroll: {
    flexGrow: 0,
    marginHorizontal: -theme.spacing[4],
  },
  chipRow: {
    gap: theme.spacing[2],
    paddingHorizontal: theme.spacing[4],
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing[2],
  },
  chip: {
    height: theme.size.chipHeight,
    justifyContent: "center",
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: theme.colors.surfaceSubtle,
    paddingHorizontal: theme.spacing[4],
  },
  chipOn: {
    backgroundColor: theme.colors.primarySubtle,
  },
  chipText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
    fontWeight: theme.fontWeight.semibold,
  },
  chipTextOn: {
    color: theme.colors.primaryStrong,
  },
  stepperButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderButton,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperButtonDisabled: {
    opacity: 0.4,
  },
  capacityInputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  capacityInput: {
    width: 100,
    height: 48,
    marginHorizontal: 0,
    textAlign: "center",
  },
  capacityUnit: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.label.fontSize,
    lineHeight: theme.typography.label.lineHeight,
  },
  infoBox: {
    marginHorizontal: theme.layout.screenX,
    marginBottom: theme.spacing[4],
  },
  quickPresetScroll: {
    marginTop: theme.spacing[3],
  },
  errorText: {
    marginHorizontal: theme.layout.screenX,
    marginTop: 12,
    color: theme.colors.dangerText,
    fontSize: theme.typography.caption.fontSize,
    lineHeight: theme.typography.caption.lineHeight,
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: theme.layout.screenX,
    paddingTop: 24,
    paddingBottom: Platform.OS === "ios" ? 28 : 16,
  },
});
