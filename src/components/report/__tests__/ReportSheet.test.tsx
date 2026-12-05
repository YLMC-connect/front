import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import type { ReactElement } from "react";
import { ReportSheet } from "../ReportSheet";
import { reportService } from "../../../services/reportService";

jest.mock("../../../services/reportService", () => {
  const actual = jest.requireActual("../../../services/reportService");
  return { ...actual, reportService: { submitReport: jest.fn() } };
});

const submitReport = reportService.submitReport as jest.Mock;

function renderSheet(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

describe("ReportSheet", () => {
  beforeEach(() => submitReport.mockReset());

  it("sends the chosen reason and tells the caller when it is done", async () => {
    submitReport.mockResolvedValue(undefined);
    const onReported = jest.fn();
    renderSheet(
      <ReportSheet
        target={{ type: "SHARE", id: "10" }}
        onClose={jest.fn()}
        onReported={onReported}
      />,
    );

    fireEvent.press(screen.getByText("광고·도배"));
    fireEvent.press(screen.getByTestId("radio-sheet-confirm"));

    await waitFor(() => expect(onReported).toHaveBeenCalledTimes(1));
    expect(submitReport.mock.calls[0][0]).toEqual({
      targetType: "SHARE",
      targetId: "10",
      reason: "SPAM",
      content: "",
    });
  });

  it("needs a detail before sending an 'other' report", () => {
    renderSheet(
      <ReportSheet
        target={{ type: "SHARE_COMMENT", id: "3" }}
        onClose={jest.fn()}
        onReported={jest.fn()}
      />,
    );

    fireEvent.press(screen.getByText("기타"));
    fireEvent.press(screen.getByTestId("radio-sheet-confirm"));
    expect(submitReport).not.toHaveBeenCalled();
  });

  it("shows a message in the sheet when sending fails", async () => {
    submitReport.mockRejectedValue(new Error("boom"));
    const onReported = jest.fn();
    renderSheet(
      <ReportSheet
        target={{ type: "COMMUNION_NOTICE", id: "5" }}
        onClose={jest.fn()}
        onReported={onReported}
      />,
    );

    fireEvent.press(screen.getByText("욕설·비방"));
    fireEvent.press(screen.getByTestId("radio-sheet-confirm"));

    expect(await screen.findByTestId("report-sheet-error")).toBeTruthy();
    expect(onReported).not.toHaveBeenCalled();
  });
});
