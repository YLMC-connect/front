import { render, screen } from "@testing-library/react-native";
import { LegalBlocks } from "../LegalBlocks";

describe("LegalBlocks", () => {
  it("collapses stacked blank lines and lifts article headings", () => {
    render(
      <LegalBlocks
        content={
          "제 1 장 총칙\n\n \n\n제 1 조 (목적)\n\n \n\n본 약관은 목적을 정합니다.\n\n \n\n① 첫째\n\n1. 둘째"
        }
      />,
    );

    expect(screen.getByText("제 1 장 총칙")).toBeTruthy();
    expect(screen.getByTestId("legal-article-heading")).toHaveTextContent(
      "제 1 조 (목적)",
    );
    // 공백만 있는 줄이 끼어 겹친 빈 줄도 문단 사이 빈 줄 하나로 줄어든다
    expect(
      screen.getByText("본 약관은 목적을 정합니다.\n\n① 첫째\n\n1. 둘째"),
    ).toBeTruthy();
  });
});
