import { useMutation } from "@tanstack/react-query";
import { reportService, type ReportInput } from "../services/reportService";

/** 글·댓글 신고. 서버에 접수만 하고 화면 데이터는 바꾸지 않는다. */
export function useReport() {
  return useMutation({
    mutationFn: (input: ReportInput) => reportService.submitReport(input),
  });
}
