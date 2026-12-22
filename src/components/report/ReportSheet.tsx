import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useReport } from "../../hooks/useReport";
import { getApiErrorMessage } from "../../lib/apiErrorMessage";
import {
  REPORT_CONTENT_MAX,
  REPORT_REASONS,
  type ReportReasonCode,
  type ReportTargetType,
} from "../../services/reportService";
import { theme } from "../../constants/theme";
import { AppText } from "../ui/app-text";
import { RadioSheet } from "../ui/dialog";
import { Textarea } from "../ui/inputs";

export type ReportTarget = {
  type: ReportTargetType;
  id: string;
};

/**
 * 글·댓글 신고 시트. 사유를 고르고(기타면 내용 필수) 서버에 보낸다.
 * 보내고 나면 onReported 로 알리고 닫는다. 실패하면 시트 안에 문구를 보인다.
 */
export function ReportSheet({
  target,
  onClose,
  onReported,
}: {
  /** 신고할 대상. null 이면 닫혀 있다. */
  target: ReportTarget | null;
  onClose: () => void;
  onReported: () => void;
}) {
  const report = useReport();
  const [reason, setReason] = useState<ReportReasonCode | "">("");
  const [content, setContent] = useState("");
  const [error, setError] = useState<string>();
  const needsContent = reason === "OTHER" && content.trim().length === 0;

  const reset = () => {
    setReason("");
    setContent("");
    setError(undefined);
  };
  const close = () => {
    if (report.isPending) return;
    reset();
    onClose();
  };
  const submit = () => {
    if (!target || !reason || needsContent || report.isPending) return;
    setError(undefined);
    report.mutate(
      { targetType: target.type, targetId: target.id, reason, content },
      {
        onSuccess: () => {
          reset();
          onReported();
        },
        onError: (submitError) =>
          setError(
            getApiErrorMessage(
              submitError,
              {},
              "신고를 보내지 못했어요. 잠시 후 다시 시도해주세요.",
            ),
          ),
      },
    );
  };

  return (
    <RadioSheet
      visible={target !== null}
      title="신고하기"
      hint="신고한 내용은 교회 담당자가 확인해요. 누가 신고했는지는 상대에게 알리지 않아요."
      options={REPORT_REASONS}
      value={reason}
      onValueChange={(value) => setReason(value as ReportReasonCode)}
      confirmText={report.isPending ? "보내는 중" : "신고하기"}
      confirmDisabled={!reason || needsContent || report.isPending}
      danger
      onClose={close}
      onConfirm={submit}
    >
      <View style={styles.detail}>
        <Textarea
          label={reason === "OTHER" ? "신고 내용" : "신고 내용 (선택)"}
          value={content}
          onChangeText={(text) => setContent(text.slice(0, REPORT_CONTENT_MAX))}
          placeholder={
            reason === "OTHER"
              ? "내용을 적어야 신고할 수 있어요."
              : "어떤 점이 문제인지 적어 주세요."
          }
          testID="report-sheet-content"
        />
        {error ? (
          <AppText
            variant="label"
            tone="danger"
            style={styles.error}
            testID="report-sheet-error"
          >
            {error}
          </AppText>
        ) : null}
      </View>
    </RadioSheet>
  );
}

const styles = StyleSheet.create({
  detail: { marginTop: theme.spacing[3] },
  error: { marginTop: theme.spacing[2] },
});
