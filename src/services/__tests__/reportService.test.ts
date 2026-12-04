import { createReportService } from "../reportService";

function makeClient() {
  return { request: jest.fn().mockResolvedValue(1) };
}

describe("reportService.submitReport", () => {
  it("posts the target, reason and trimmed detail to /api/reports", async () => {
    const client = makeClient();
    await createReportService(client).submitReport({
      targetType: "SHARE_COMMENT",
      targetId: "42",
      reason: "OTHER",
      content: "  전화번호가 적혀 있어요  ",
    });

    expect(client.request).toHaveBeenCalledWith("/api/reports", {
      method: "POST",
      body: JSON.stringify({
        targetType: "SHARE_COMMENT",
        targetId: 42,
        reportReasonCode: "OTHER",
        content: "전화번호가 적혀 있어요",
      }),
    });
  });

  it("leaves out an empty detail", async () => {
    const client = makeClient();
    await createReportService(client).submitReport({
      targetType: "SHARE",
      targetId: "7",
      reason: "SPAM",
      content: "   ",
    });

    expect(JSON.parse(client.request.mock.calls[0][1].body)).toEqual({
      targetType: "SHARE",
      targetId: 7,
      reportReasonCode: "SPAM",
    });
  });

  it("refuses an id that is not a number without calling the server", async () => {
    const client = makeClient();
    await expect(
      createReportService(client).submitReport({
        targetType: "COMMUNION_NOTICE",
        targetId: "abc",
        reason: "SPAM",
      }),
    ).rejects.toThrow("신고할 글을 찾지 못했어요.");
    expect(client.request).not.toHaveBeenCalled();
  });
});
