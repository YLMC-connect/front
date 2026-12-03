import { routeBaseOf } from "../routeBase";

describe("routeBaseOf", () => {
  it("마이페이지 안에서는 /mypage 를 붙여 마이페이지 스택에 쌓는다", () => {
    expect(routeBaseOf("/mypage/activity")).toBe("/mypage");
    expect(routeBaseOf("/mypage/market/3")).toBe("/mypage");
    expect(routeBaseOf("/mypage")).toBe("/mypage");
  });

  it("탭에서는 앞부분 없이 탭 스택 경로를 쓴다", () => {
    expect(routeBaseOf("/market/3")).toBe("");
    expect(routeBaseOf("/group/1")).toBe("");
    expect(routeBaseOf("/mypages")).toBe("");
  });
});
