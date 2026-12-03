import { splitLegalBlocks, tidyLegalText } from "../LegalDocumentScreen";

describe("tidyLegalText", () => {
  it("collapses runs of blank or space-only lines into one blank line", () => {
    expect(
      tidyLegalText(
        "제 1 장 총칙\r\n\r\n   \r\n\r\n제 1 조 (목적)\n \n\n본 약관은  \n",
      ),
    ).toBe("제 1 장 총칙\n\n제 1 조 (목적)\n\n본 약관은");
  });

  it("keeps a single blank line between paragraphs", () => {
    expect(tidyLegalText("가\n\n나\n다")).toBe("가\n\n나\n다");
  });
});

describe("splitLegalBlocks", () => {
  it("lifts article lines out as headings and keeps body lines together", () => {
    expect(
      splitLegalBlocks(
        "서문입니다.\n\n제 1 조 (목적)\n이 약관은...\n둘째 줄\n\n제2조의2(정의)\n정의 내용\n제3조\n효력",
      ),
    ).toEqual([
      { kind: "text", text: "서문입니다." },
      { kind: "heading", text: "제 1 조 (목적)" },
      { kind: "text", text: "이 약관은...\n둘째 줄" },
      { kind: "heading", text: "제2조의2(정의)" },
      { kind: "text", text: "정의 내용" },
      { kind: "heading", text: "제3조" },
      { kind: "text", text: "효력" },
    ]);
  });

  it("does not treat a sentence that mentions an article as a heading", () => {
    expect(splitLegalBlocks("제1조에 따라 처리합니다.")).toEqual([
      { kind: "text", text: "제1조에 따라 처리합니다." },
    ]);
  });
});
