import { resolveImageUrl } from "../imageUrl";

describe("resolveImageUrl", () => {
  const previous = process.env.EXPO_PUBLIC_API_URL;

  afterEach(() => {
    // undefined 를 넣으면 문자열 "undefined" 가 되므로 없던 값은 지운다
    if (previous === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = previous;
  });

  it("앞부분 없는 서버 경로에 API 주소를 붙인다", () => {
    process.env.EXPO_PUBLIC_API_URL = "https://api.example.test/";
    expect(resolveImageUrl("/images/share/a.jpg")).toBe(
      "https://api.example.test/images/share/a.jpg",
    );
    expect(resolveImageUrl("images/share/a.jpg")).toBe(
      "https://api.example.test/images/share/a.jpg",
    );
  });

  it("전체 주소와 기기 안 파일은 그대로 둔다", () => {
    process.env.EXPO_PUBLIC_API_URL = "https://api.example.test";
    for (const raw of [
      "https://cdn.example.test/a.jpg",
      "file:///tmp/a.jpg",
      "content://media/1",
      "data:image/png;base64,AA",
    ]) {
      expect(resolveImageUrl(raw)).toBe(raw);
    }
  });
});
