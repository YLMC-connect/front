import { formatRelativeTime } from "../relativeTime";

describe("formatRelativeTime", () => {
  const now = new Date("2026-12-05T12:00:00");

  it.each([
    ["2026-12-05T11:59:40", "방금 전"],
    ["2026-12-05T12:05:00", "방금 전"],
    ["2026-12-05T11:57:00", "3분 전"],
    ["2026-12-05T09:00:00", "3시간 전"],
    ["2026-12-03T12:00:00", "2일 전"],
    ["2026-11-20T12:00:00", "2026.11.20"],
  ])("formats %s as %s", (createdAt, label) => {
    expect(formatRelativeTime(createdAt, now)).toBe(label);
  });

  it("returns unreadable values as is", () => {
    expect(formatRelativeTime("어제", now)).toBe("어제");
  });
});
