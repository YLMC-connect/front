/**
 * 서버 약관 본문의 빈 줄을 정리한다. 관리자 편집기에서 온 글은 문단 사이에 빈 줄(공백만 있는 줄 포함)이
 * 여러 개 겹쳐 화면에 큰 빈칸이 생기므로, 연달아 있는 빈 줄은 하나로 줄인다.
 */
export function tidyLegalText(content: string): string {
  return content
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[\s\u00a0]+$/, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** '제 1 조 (목적)'·'제2조의2' 처럼 조가 시작되는 줄. */
const ARTICLE_HEADING = /^제\s*\d+\s*조(?:\s*의\s*\d+)?(?=[\s(（]|$)/;

export type LegalBlock = { kind: "heading" | "text"; text: string };

/**
 * 정리한 약관 본문을 조 제목 줄과 본문 덩어리로 나눈다. 조 제목은 소제목으로 띄우고,
 * 그 사이 줄은 줄바꿈을 살린 한 덩어리 본문으로 둔다. 빈 줄만 있는 덩어리는 버린다.
 */
export function splitLegalBlocks(content: string): LegalBlock[] {
  const blocks: LegalBlock[] = [];
  let buffer: string[] = [];
  const flush = () => {
    const text = buffer.join("\n").trim();
    if (text) blocks.push({ kind: "text", text });
    buffer = [];
  };
  for (const line of tidyLegalText(content).split("\n")) {
    if (ARTICLE_HEADING.test(line.trim())) {
      flush();
      blocks.push({ kind: "heading", text: line.trim() });
    } else {
      buffer.push(line);
    }
  }
  flush();
  return blocks;
}
