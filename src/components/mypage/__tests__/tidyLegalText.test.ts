import { tidyLegalText } from "../LegalDocumentScreen";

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
