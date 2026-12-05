import { apiClient } from "../lib/apiClient";

/**
 * 신고 대상 종류. 서버(`POST /api/reports`)는 문자열을 그대로 저장하므로 앱이 이름을 정한다(features/common.md).
 */
export type ReportTargetType = "SHARE" | "SHARE_COMMENT" | "COMMUNION_NOTICE";

/** 신고 사유 코드. 서버 칸 길이 20자 안에서 앱이 정한다. */
export type ReportReasonCode =
  | "SPAM"
  | "ABUSIVE"
  | "OBSCENE"
  | "PRIVACY"
  | "OTHER";

export const REPORT_REASONS: readonly {
  value: ReportReasonCode;
  label: string;
  description?: string;
}[] = [
  { value: "SPAM", label: "광고·도배", description: "판매 광고, 같은 글 반복" },
  {
    value: "ABUSIVE",
    label: "욕설·비방",
    description: "다른 사람을 깎아내리는 말",
  },
  { value: "OBSCENE", label: "음란하거나 불쾌한 내용" },
  { value: "PRIVACY", label: "개인정보 노출", description: "전화번호·주소 등" },
  { value: "OTHER", label: "기타" },
];

/** 상세 내용 최대 글자 수. 서버 칸(255자)보다 여유 있게 둔다. */
export const REPORT_CONTENT_MAX = 200;

export type ReportInput = {
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReasonCode;
  content?: string;
};

type ReportApiClient = {
  request<T>(
    path: string,
    options?: { method?: string; body?: string },
  ): Promise<T | null>;
};

export function createReportService(client: ReportApiClient = apiClient) {
  return {
    async submitReport({
      targetType,
      targetId,
      reason,
      content,
    }: ReportInput): Promise<void> {
      const id = Number(targetId);
      if (!Number.isSafeInteger(id)) {
        throw new Error("신고할 글을 찾지 못했어요.");
      }
      const detail = content?.trim().slice(0, REPORT_CONTENT_MAX);
      await client.request<number>("/api/reports", {
        method: "POST",
        body: JSON.stringify({
          targetType,
          targetId: id,
          reportReasonCode: reason,
          ...(detail ? { content: detail } : {}),
        }),
      });
    },
  };
}

export const reportService = createReportService();
