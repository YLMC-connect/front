import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppIcon } from "@/components/ui/app-icon";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AppText,
  DatePickerSheet,
  ErrorState,
  ModalFormSection as Section,
  ModalFormTextInput as FormInput,
  Skeleton,
  StepFormLayout,
} from "../../src/components/ui";
import { ChoiceChips } from "../../src/components/group/ChoiceChips";
import { theme } from "../../src/constants/theme";
import {
  useCreateGroup,
  useGroupCategories,
  useGroupDetail,
  useUpdateGroup,
} from "../../src/hooks/useGroups";
import { useStepForm } from "../../src/hooks/useStepForm";
import { FALLBACK_GROUP_CATEGORIES } from "../../src/services/groupMapper";
import {
  formatVolunteerDate,
  formatVolunteerSchedule,
  parseVolunteerSchedule,
  type VolunteerTime,
} from "../../src/lib/volunteerSchedule";
import type { GroupDetail } from "../../src/types/group";

/**
 * 봉사 개설·수정. 봉사는 한 번 모이는 일정이라 소모임과 달리 한 화면에 필요한 칸만 둔다:
 * 봉사 이름 · 날짜 · 시간 · 장소 · 모집 인원 · 봉사 내용 · 신청 승인.
 * 날짜·시간은 서버에 칸이 없어 `schedule` 글자로 합쳐 보낸다(#533).
 */

interface VolunteerValues {
  name: string;
  date: Date | null;
  time: VolunteerTime | null;
  location: string;
  maxMembers: number;
  description: string;
  requiresApproval: boolean;
  /** 서버 카테고리(필수). 봉사는 고르지 않고 수정이면 그대로, 새로 만들면 "기타"로 보낸다. */
  category: string;
}

const emptyValues: VolunteerValues = {
  name: "",
  date: null,
  time: null,
  location: "",
  maxMembers: 10,
  description: "",
  requiresApproval: false,
  category: "",
};

const MERIDIEM_ITEMS = [
  { key: "am", label: "오전" },
  { key: "pm", label: "오후" },
] as const;
const HOUR_ITEMS = Array.from({ length: 12 }, (_, index) => {
  const hour = index + 1;
  return { key: String(hour), label: `${hour}시` };
});
const MINUTE_ITEMS = [
  { key: "0", label: "00분" },
  { key: "30", label: "30분" },
] as const;
const CAPACITY_ITEMS = [5, 10, 20, 30].map((count) => ({
  key: String(count),
  label: `${count}명`,
}));

function toValues(detail: GroupDetail): VolunteerValues {
  const parsed = parseVolunteerSchedule(detail.schedule);
  return {
    name: detail.name,
    date: parsed?.date ?? null,
    time: parsed?.time ?? null,
    location: detail.location,
    maxMembers: detail.maxMembers,
    description: detail.description,
    requiresApproval: detail.requiresApproval,
    category: detail.category,
  };
}

export default function VolunteerNewModal() {
  const params = useLocalSearchParams<{ id?: string }>();
  const detail = useGroupDetail(params.id ?? "");

  if (!params.id) {
    return <VolunteerForm initialValues={emptyValues} />;
  }
  if (!detail.data) {
    return (
      <VolunteerEditLoading
        error={detail.isError ? detail.error : undefined}
        onRetry={() => void detail.refetch()}
      />
    );
  }
  return (
    <VolunteerForm
      key={params.id}
      groupId={params.id}
      initialValues={toValues(detail.data)}
      originalSchedule={detail.data.schedule}
    />
  );
}

function VolunteerEditLoading({
  error,
  onRetry,
}: {
  error?: unknown;
  onRetry: () => void;
}) {
  const form = useStepForm({ total: 1, isDirty: false });
  return (
    <StepFormLayout
      form={form}
      title="봉사 수정"
      heading="어떤 봉사인가요?"
      submitLabel="저장하기"
      onNext={() => undefined}
      onSubmit={() => undefined}
      loading
      testID="volunteer-form-screen"
      submitTestID="volunteer-submit"
    >
      {error ? (
        <ErrorState
          message="봉사 정보를 불러오지 못했어요. 다시 시도해주세요."
          error={error}
          onRetry={onRetry}
        />
      ) : (
        <View
          accessibilityLabel="봉사 정보를 불러오는 중"
          style={styles.loadingFields}
        >
          <Skeleton height={104} radius={theme.radius.md} />
          <Skeleton height={140} radius={theme.radius.md} />
          <Skeleton height={180} radius={theme.radius.md} />
        </View>
      )}
    </StepFormLayout>
  );
}

type FieldKey = "name" | "date" | "time" | "location" | "description";

function VolunteerForm({
  groupId,
  initialValues,
  originalSchedule,
}: {
  groupId?: string;
  initialValues: VolunteerValues;
  /** 수정 중인 봉사의 원래 일정 글자. 앱 모양이 아니면(관리자가 쓴 글자) 날짜를 새로 고르기 전까지 그대로 둔다. */
  originalSchedule?: string;
}) {
  const isEdit = Boolean(groupId);
  const router = useRouter();
  const createGroup = useCreateGroup();
  const updateGroup = useUpdateGroup(groupId ?? "");
  const categoriesQuery = useGroupCategories();
  const [values, setValues] = useState(initialValues);
  const [capacity, setCapacity] = useState(String(initialValues.maxMembers));
  const [dateOpen, setDateOpen] = useState(false);
  const [fieldError, setFieldError] = useState<{
    field: FieldKey;
    message: string;
  }>();
  const [error, setError] = useState<string>();

  const isDirty =
    JSON.stringify(values) !== JSON.stringify(initialValues) ||
    capacity !== String(initialValues.maxMembers);
  const form = useStepForm({ total: 1, isDirty });
  const isPending = createGroup.isPending || updateGroup.isPending;

  const update = <Key extends keyof VolunteerValues>(
    key: Key,
    value: VolunteerValues[Key],
  ) => {
    setError(undefined);
    if (key === fieldError?.field) setFieldError(undefined);
    setValues((current) => ({ ...current, [key]: value }));
  };

  const setTime = (
    next: Partial<{ pm: boolean; hour12: number; minute: number }>,
  ) => {
    const current = values.time ?? { hour: 14, minute: 0 };
    const pm = next.pm ?? current.hour >= 12;
    const hour12 =
      next.hour12 ?? (current.hour % 12 === 0 ? 12 : current.hour % 12);
    const minute = next.minute ?? current.minute;
    update("time", { hour: (hour12 % 12) + (pm ? 12 : 0), minute });
  };

  // 새로 만들 때 보낼 카테고리: 서버 목록의 "기타"(없으면 마지막 칸).
  const categoryOptions = categoriesQuery.data?.length
    ? categoriesQuery.data
    : FALLBACK_GROUP_CATEGORIES;
  const defaultCategory =
    (
      categoryOptions.find((category) => category.name.trim() === "기타") ??
      categoryOptions[categoryOptions.length - 1]
    )?.code ?? "OTHER";

  // 수정 중인 봉사의 일정이 앱 모양이 아니면 날짜·시간을 비워 두고, 그대로 저장하면 원래 글자를 보낸다.
  const keepsOriginalSchedule =
    isEdit && !values.date && !values.time && Boolean(originalSchedule);

  const validate = (): { field: FieldKey; message: string } | undefined => {
    const name = values.name.trim();
    if (name.length < 2 || name.length > 20) {
      return { field: "name", message: "봉사 이름은 2~20자로 입력해주세요." };
    }
    if (!keepsOriginalSchedule) {
      if (!values.date) return { field: "date", message: "날짜를 골라주세요." };
      if (!values.time) return { field: "time", message: "시간을 골라주세요." };
    }
    if (!values.location.trim()) {
      return { field: "location", message: "장소를 입력해주세요." };
    }
    const description = values.description.trim();
    if (description.length < 5 || description.length > 200) {
      return {
        field: "description",
        message: "봉사 내용은 5~200자로 입력해주세요.",
      };
    }
    return undefined;
  };

  const submit = async () => {
    const invalid = validate();
    if (invalid) {
      setFieldError(invalid);
      return;
    }
    const maxMembers = Number(capacity);
    if (!Number.isInteger(maxMembers) || maxMembers < 2 || maxMembers > 100) {
      setError("모집 인원은 2~100명으로 입력해주세요.");
      return;
    }
    const schedule =
      values.date && values.time
        ? formatVolunteerSchedule(values.date, values.time)
        : (originalSchedule ?? "");
    setError(undefined);
    try {
      if (groupId) {
        await updateGroup.mutateAsync({
          name: values.name,
          description: values.description,
          category: values.category || defaultCategory,
          maxMembers,
          schedule,
          location: values.location,
          requiresApproval: values.requiresApproval,
        });
        form.leave(() => router.back());
      } else {
        const created = await createGroup.mutateAsync({
          kind: "service",
          name: values.name,
          description: values.description,
          category: defaultCategory,
          maxMembers,
          schedule,
          location: values.location,
          requiresApproval: values.requiresApproval,
        });
        form.leave(() => {
          router.back();
          router.push(`/group/${created.id}`);
        });
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : isEdit
            ? "봉사를 수정하지 못했어요."
            : "봉사를 개설하지 못했어요.",
      );
    }
  };

  const errorFor = (field: FieldKey) =>
    fieldError?.field === field ? fieldError.message : undefined;
  const time = values.time;
  const hour12 = time ? (time.hour % 12 === 0 ? 12 : time.hour % 12) : null;

  return (
    <StepFormLayout
      form={form}
      title={isEdit ? "봉사 수정" : "봉사 개설"}
      heading="어떤 봉사인가요?"
      submitLabel={isEdit ? "저장하기" : "봉사 개설"}
      onNext={() => undefined}
      onSubmit={submit}
      loading={isPending}
      error={error}
      testID="volunteer-form-screen"
      submitTestID="volunteer-submit"
    >
      <Section
        card
        label="봉사 이름"
        required
        hint={`${values.name.length}/20`}
      >
        <FormInput
          style={styles.cardField}
          accessibilityLabel="봉사 이름"
          value={values.name}
          onChangeText={(name) => update("name", name)}
          maxLength={20}
          placeholder="예: 성탄 주방 봉사"
          error={errorFor("name")}
          testID="volunteer-form-name"
        />
      </Section>

      <Section card label="날짜" required>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            values.date
              ? `날짜 ${formatVolunteerDate(values.date)}. 바꾸기`
              : "날짜 고르기"
          }
          onPress={() => setDateOpen(true)}
          style={styles.pickField}
          testID="volunteer-form-date"
        >
          <AppText
            variant="body"
            tone={values.date ? undefined : "muted"}
            style={styles.pickText}
          >
            {values.date
              ? formatVolunteerDate(values.date)
              : keepsOriginalSchedule
                ? originalSchedule
                : "날짜를 골라주세요"}
          </AppText>
          <AppIcon name="calendar" size={18} color={theme.colors.textMuted} />
        </Pressable>
        {errorFor("date") ? (
          <AppText variant="caption" tone="danger" style={styles.fieldError}>
            {errorFor("date")}
          </AppText>
        ) : null}
      </Section>

      <Section card label="시간" required>
        <ChoiceChips
          items={MERIDIEM_ITEMS}
          active={time ? (time.hour >= 12 ? "pm" : "am") : ""}
          onChange={(key) => setTime({ pm: key === "pm" })}
          testIDPrefix="volunteer-form-meridiem"
        />
        <ChoiceChips
          items={HOUR_ITEMS}
          active={hour12 ? String(hour12) : ""}
          onChange={(key) => setTime({ hour12: Number(key) })}
          style={styles.chipGap}
          testIDPrefix="volunteer-form-hour"
          wrap
        />
        <ChoiceChips
          items={MINUTE_ITEMS}
          active={time ? String(time.minute) : ""}
          onChange={(key) => setTime({ minute: Number(key) })}
          style={styles.chipGap}
          testIDPrefix="volunteer-form-minute"
        />
        {errorFor("time") ? (
          <AppText variant="caption" tone="danger" style={styles.fieldError}>
            {errorFor("time")}
          </AppText>
        ) : null}
      </Section>

      <Section card label="장소" required>
        <FormInput
          style={styles.cardField}
          accessibilityLabel="봉사 장소"
          value={values.location}
          onChangeText={(location) => update("location", location)}
          placeholder="예: 본당 주방"
          error={errorFor("location")}
          testID="volunteer-form-location"
        />
      </Section>

      <Section card label="모집 인원" required hint="2~100명">
        <View style={styles.capacityRow}>
          <FormInput
            accessibilityLabel="봉사 모집 인원"
            keyboardType="number-pad"
            value={capacity}
            onChangeText={setCapacity}
            style={styles.capacityInput}
            testID="volunteer-form-capacity"
          />
          <AppText variant="label" tone="muted">
            명
          </AppText>
        </View>
        <ChoiceChips
          items={CAPACITY_ITEMS}
          active={capacity}
          onChange={setCapacity}
          style={styles.chipGap}
          testIDPrefix="volunteer-form-capacity"
        />
      </Section>

      <Section
        card
        label="봉사 내용"
        required
        hint={`${values.description.length}/200`}
      >
        <FormInput
          style={styles.cardField}
          accessibilityLabel="봉사 내용"
          multiline
          value={values.description}
          onChangeText={(description) => update("description", description)}
          maxLength={200}
          placeholder="하는 일, 준비물 등을 적어 주세요 (5자 이상)"
          error={errorFor("description")}
          textAlignVertical="top"
          testID="volunteer-form-description"
        />
      </Section>

      <Section card label="신청 방식">
        <Checkbox
          checked={values.requiresApproval}
          onChange={(next) => update("requiresApproval", next)}
          accessibilityLabel="신청 승인 받기. 담당자가 승인해야 신청이 확정돼요."
          testID="volunteer-form-requires-approval"
          label={
            <>
              <AppText variant="body" weight="semibold">
                신청 승인 받기
              </AppText>
              <AppText variant="label" tone="muted">
                켜면 담당자가 승인해야 신청이 확정돼요.
              </AppText>
            </>
          }
        />
      </Section>

      <DatePickerSheet
        visible={dateOpen}
        title="봉사 날짜"
        value={values.date}
        onChange={(date) => update("date", date)}
        onClose={() => setDateOpen(false)}
      />
    </StepFormLayout>
  );
}

const styles = StyleSheet.create({
  loadingFields: {
    paddingHorizontal: theme.layout.screenX,
    gap: theme.spacing[4],
  },
  cardField: { marginHorizontal: 0 },
  pickField: {
    minHeight: theme.size.inputHeight,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
    paddingHorizontal: theme.spacing[4],
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  pickText: { flex: 1 },
  fieldError: { marginTop: theme.spacing[2] },
  chipGap: { marginTop: theme.spacing[3] },
  capacityRow: {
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
});
