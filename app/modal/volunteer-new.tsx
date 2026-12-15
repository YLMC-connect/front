import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppIcon } from "@/components/ui/app-icon";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AppText,
  BottomSheet,
  Button,
  DatePickerSheet,
  ErrorState,
  ModalFormSection as Section,
  ModalFormTextInput as FormInput,
  Skeleton,
  StepFormLayout,
} from "../../src/components/ui";
import { CapacityStepper } from "../../src/components/group/CapacityStepper";
import { snapToWheel, TimeWheel } from "../../src/components/group/TimeWheel";
import { theme } from "../../src/constants/theme";
import {
  useCreateGroup,
  useGroupCategories,
  useGroupDetail,
  useUpdateGroup,
} from "../../src/hooks/useGroups";
import { communionApiErrorMessages } from "../../src/constants/apiErrorMessages";
import { useStepForm } from "../../src/hooks/useStepForm";
import { getApiErrorMessage } from "../../src/lib/apiErrorMessage";
import { FALLBACK_GROUP_CATEGORIES } from "../../src/services/groupMapper";
import {
  formatVolunteerDate,
  formatVolunteerSchedule,
  parseVolunteerSchedule,
  formatVolunteerTime,
  toMinutes,
  type VolunteerTime,
} from "../../src/lib/volunteerSchedule";
import type { GroupDetail } from "../../src/types/group";

/**
 * 봉사 개설·수정. 소모임 개설과 같은 두 단계 흐름:
 * 1단계 "어떤 봉사인가요?"(봉사 이름·봉사 내용) → 2단계 "언제·어디서 하나요?"(날짜·시작~끝 시간·장소·모집 인원·신청 승인).
 * 날짜·시간은 서버에 칸이 없어 `schedule` 글자로 합쳐 보낸다(이슈 533).
 */

interface VolunteerValues {
  name: string;
  date: Date | null;
  start: VolunteerTime | null;
  end: VolunteerTime | null;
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
  start: null,
  end: null,
  location: "",
  // 서버 모집 인원은 개설자를 포함한다. 화면의 필요한 인원(10명) + 개설자 1명.
  maxMembers: 11,
  description: "",
  requiresApproval: false,
  category: "",
};

const STEP_HEADINGS = ["어떤 봉사인가요?", "언제·어디서 하나요?"] as const;
/** 시간 칸을 처음 열 때 바퀴가 서 있는 곳. */
const DEFAULT_START: VolunteerTime = { hour: 10, minute: 0 };
/** 시작을 고르면 끝이 비었거나 시작보다 이르면 2시간 뒤로 채운다. */
const DEFAULT_LENGTH_MINUTES = 120;

/** "3시간", "1시간 30분", "30분". */
function durationLabel(start: VolunteerTime, end: VolunteerTime) {
  const minutes = toMinutes(end) - toMinutes(start);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours && rest) return `${hours}시간 ${rest}분`;
  return hours ? `${hours}시간` : `${rest}분`;
}

function toValues(detail: GroupDetail): VolunteerValues {
  const parsed = parseVolunteerSchedule(detail.schedule);
  return {
    name: detail.name,
    date: parsed?.date ?? null,
    start: parsed?.start ?? null,
    end: parsed?.end ?? null,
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
  const form = useStepForm({ total: STEP_HEADINGS.length, isDirty: false });
  return (
    <StepFormLayout
      form={form}
      title="봉사 수정"
      heading={STEP_HEADINGS[0]}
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
  /** 필요한 인원(개설자 제외). 서버 maxParticipants 는 개설자를 포함해 +1 해서 보낸다. */
  const initialNeeded = String(Math.max(initialValues.maxMembers - 1, 1));
  const [capacity, setCapacity] = useState(initialNeeded);
  const [dateOpen, setDateOpen] = useState(false);
  const [timeSheet, setTimeSheet] = useState<"start" | "end" | null>(null);
  /** 시간 시트에서 굴리는 중인 값. [확인]을 눌러야 칸에 들어간다. */
  const [draftTime, setDraftTime] = useState<VolunteerTime>(DEFAULT_START);
  const [fieldError, setFieldError] = useState<{
    field: FieldKey;
    message: string;
  }>();
  const [error, setError] = useState<string>();

  const isDirty =
    JSON.stringify(values) !== JSON.stringify(initialValues) ||
    capacity !== initialNeeded;
  const form = useStepForm({
    total: STEP_HEADINGS.length,
    isDirty,
    onStepChange: () => {
      setError(undefined);
      setFieldError(undefined);
    },
  });
  const isPending = createGroup.isPending || updateGroup.isPending;

  const update = <Key extends keyof VolunteerValues>(
    key: Key,
    value: VolunteerValues[Key],
  ) => {
    setError(undefined);
    if (key === fieldError?.field) setFieldError(undefined);
    setValues((current) => ({ ...current, [key]: value }));
  };

  const pickStart = (start: VolunteerTime) => {
    setError(undefined);
    if (fieldError?.field === "time") setFieldError(undefined);
    setValues((current) => {
      const keepEnd = current.end && toMinutes(current.end) > toMinutes(start);
      const autoEnd = Math.min(
        toMinutes(start) + DEFAULT_LENGTH_MINUTES,
        23 * 60 + 50,
      );
      let end = current.end;
      if (!keepEnd) {
        // 시작이 너무 늦어 끝을 그날 안에 채울 수 없으면 비워 두고 고르게 한다
        end =
          autoEnd > toMinutes(start)
            ? { hour: Math.floor(autoEnd / 60), minute: autoEnd % 60 }
            : null;
      }
      return { ...current, start, end };
    });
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
    isEdit && !values.date && !values.start && Boolean(originalSchedule);

  /** 1단계: 이름·내용. */
  const validateFirst = ():
    | { field: FieldKey; message: string }
    | undefined => {
    const name = values.name.trim();
    if (name.length < 2 || name.length > 20) {
      return { field: "name", message: "봉사 이름은 2~20자로 입력해주세요." };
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

  const onNext = () => {
    const invalid = validateFirst();
    if (invalid) {
      setFieldError(invalid);
      return;
    }
    form.next();
  };

  /** 2단계: 날짜·시간·장소. */
  const validate = (): { field: FieldKey; message: string } | undefined => {
    if (!keepsOriginalSchedule) {
      if (!values.date) return { field: "date", message: "날짜를 골라주세요." };
      // 수정에서 원래 날짜를 그대로 두면(이미 지난 봉사) 막지 않는다
      const dateUnchanged =
        initialValues.date?.getTime() === values.date.getTime();
      if (isBeforeToday(values.date) && !dateUnchanged) {
        return { field: "date", message: "지난 날짜는 고를 수 없어요." };
      }
      if (!values.start || !values.end) {
        return { field: "time", message: "시작·끝 시간을 골라주세요." };
      }
      if (toMinutes(values.end) <= toMinutes(values.start)) {
        return { field: "time", message: "끝 시간은 시작보다 늦어야 해요." };
      }
    }
    if (!values.location.trim()) {
      return { field: "location", message: "장소를 입력해주세요." };
    }
    return undefined;
  };

  const submit = async () => {
    const invalid = validate();
    if (invalid) {
      setFieldError(invalid);
      return;
    }
    const needed = Number(capacity);
    if (!Number.isInteger(needed) || needed < 1 || needed > 99) {
      setError("필요한 인원은 1~99명으로 입력해주세요.");
      return;
    }
    // 서버는 개설자를 포함해 최소 2명을 받는다(개설자 1 + 필요한 인원).
    const maxMembers = needed + 1;
    const schedule =
      values.date && values.start && values.end
        ? formatVolunteerSchedule(values.date, values.start, values.end)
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
        getApiErrorMessage(
          submitError,
          communionApiErrorMessages,
          isEdit ? "봉사를 수정하지 못했어요." : "봉사를 개설하지 못했어요.",
        ),
      );
    }
  };

  const errorFor = (field: FieldKey) =>
    fieldError?.field === field ? fieldError.message : undefined;
  const { start, end } = values;
  const openTimeSheet = (which: "start" | "end") => {
    const current = which === "end" ? end : start;
    setDraftTime(
      snapToWheel(
        current ?? (which === "end" && start ? start : DEFAULT_START),
      ),
    );
    setTimeSheet(which);
  };
  const confirmTime = () => {
    if (timeSheet === "end") update("end", draftTime);
    else pickStart(draftTime);
    setTimeSheet(null);
  };
  const draftEndTooEarly =
    timeSheet === "end" &&
    start !== null &&
    toMinutes(draftTime) <= toMinutes(start);

  return (
    <StepFormLayout
      form={form}
      title={isEdit ? "봉사 수정" : "봉사 개설"}
      heading={STEP_HEADINGS[form.step]}
      submitLabel={isEdit ? "저장하기" : "봉사 개설"}
      onNext={onNext}
      onSubmit={submit}
      loading={isPending}
      error={error}
      testID="volunteer-form-screen"
      submitTestID="volunteer-submit"
    >
      {form.step === 0 ? (
        <>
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
        </>
      ) : null}

      {form.step === 1 ? (
        <>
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
              <AppIcon
                name="calendar"
                size={18}
                color={theme.colors.textMuted}
              />
            </Pressable>
            {errorFor("date") ? (
              <AppText
                variant="caption"
                tone="danger"
                style={styles.fieldError}
              >
                {errorFor("date")}
              </AppText>
            ) : null}
          </Section>

          <Section card label="시간" required>
            <View style={styles.timeRow}>
              <TimeField
                label="시작"
                value={start}
                onPress={() => openTimeSheet("start")}
                testID="volunteer-form-start"
              />
              <AppText variant="body" tone="muted">
                ~
              </AppText>
              <TimeField
                label="끝"
                value={end}
                onPress={() => openTimeSheet(start ? "end" : "start")}
                testID="volunteer-form-end"
              />
            </View>
            {start && end && toMinutes(end) > toMinutes(start) ? (
              <AppText
                variant="caption"
                tone="muted"
                style={styles.fieldError}
                testID="volunteer-form-duration"
              >
                {`${formatVolunteerTime(start)}부터 ${formatVolunteerTime(end)}까지 · ${durationLabel(start, end)}`}
              </AppText>
            ) : null}
            {errorFor("time") ? (
              <AppText
                variant="caption"
                tone="danger"
                style={styles.fieldError}
              >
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

          <Section card label="필요한 인원" required hint="1~99명">
            <CapacityStepper
              value={capacity}
              onChange={setCapacity}
              min={1}
              max={99}
              label="봉사 필요한 인원"
              testIDPrefix="volunteer-form-capacity"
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
        </>
      ) : null}

      <BottomSheet
        visible={timeSheet !== null}
        title={timeSheet === "end" ? "끝 시간" : "시작 시간"}
        onClose={() => setTimeSheet(null)}
        footer={
          <Button
            size="lg"
            disabled={draftEndTooEarly}
            onPress={confirmTime}
            testID="volunteer-time-confirm"
          >
            확인
          </Button>
        }
      >
        <TimeWheel
          value={draftTime}
          onChange={setDraftTime}
          testID="volunteer-time-wheel"
        />
        {draftEndTooEarly ? (
          <AppText variant="caption" tone="danger" style={styles.fieldError}>
            끝 시간은 시작보다 늦어야 해요.
          </AppText>
        ) : null}
      </BottomSheet>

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

/** 시작·끝 시간 칸: 위에 작은 이름, 아래 고른 시각(없으면 "고르기"). 누르면 시간 시트. */
function TimeField({
  label,
  value,
  onPress,
  testID,
}: {
  label: string;
  value: VolunteerTime | null;
  onPress: () => void;
  testID: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        value
          ? `${label} 시간 ${formatVolunteerTime(value)}. 바꾸기`
          : `${label} 시간 고르기`
      }
      onPress={onPress}
      style={styles.timeField}
      testID={testID}
    >
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <AppText
        variant="body"
        weight="semibold"
        tone={value ? undefined : "muted"}
      >
        {value ? formatVolunteerTime(value) : "고르기"}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[2],
  },
  timeField: {
    flex: 1,
    minHeight: theme.size.inputHeight,
    justifyContent: "center",
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[2],
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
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
});

/** 오늘(기기 날짜)보다 이른 날짜인지. 일회성 봉사는 지난 날짜로 열지 않는다. */
function isBeforeToday(date: Date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  return day.getTime() < today.getTime();
}
