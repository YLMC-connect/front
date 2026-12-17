import {
  mapCommunionDetail,
  mapCommunionMember,
  mapCommunionMemberList,
  mapCommunionNotice,
  mapCommunionNoticeList,
  mapCommunionOverviewItem,
  mapCommunionServiceItem,
  groupCategoryName,
  readCommunionCategories,
} from "../groupMapper";

const listItem = {
  id: 1,
  type: "SMALL_GROUP",
  title: "프론트 점검 소모임",
  categoryCode: "HOBBY_CULTURE",
  maxParticipants: 5,
  currentParticipants: 1,
  status: "RECRUITING",
  leaderName: "프론트점검",
  createdAt: "2026-08-13T11:26:07.252396",
};

describe("groupMapper", () => {
  it("maps observed common-code values to domain groups", () => {
    expect(mapCommunionOverviewItem(listItem, new Set(["1"]))).toEqual({
      id: "1",
      name: "프론트 점검 소모임",
      description: "",
      category: "HOBBY_CULTURE",
      schedule: "",
      location: "",
      currentMembers: 1,
      maxMembers: 5,
      status: "open",
      isJoined: true,
    });
  });

  it("reads schedule and location from the list item", () => {
    expect(
      mapCommunionOverviewItem(
        { ...listItem, schedule: "매주 토요일", location: "교회" },
        new Set(),
      ),
    ).toMatchObject({ schedule: "매주 토요일", location: "교회" });
    expect(
      mapCommunionServiceItem({
        ...listItem,
        type: "VOLUNTEER",
        schedule: "주일 10:30",
        location: "식당",
      }),
    ).toMatchObject({ schedule: "주일 10:30", location: "식당" });
  });

  it("puts the newest notice first regardless of server order", () => {
    const notices = mapCommunionNoticeList([
      {
        id: 1,
        title: "오래된",
        content: "a",
        createdAt: "2026-11-01T09:00:00",
      },
      { id: 2, title: "최신", content: "b", createdAt: "2026-11-20T09:00:00" },
      { id: 3, title: "중간", content: "c", createdAt: "2026-11-10T09:00:00" },
    ]);
    expect(notices.map((notice) => notice.title)).toEqual([
      "최신",
      "중간",
      "오래된",
    ]);
  });

  it("keeps a category code the app does not know (BUG-43)", () => {
    expect(
      mapCommunionOverviewItem(
        { ...listItem, categoryCode: "MUSIC" },
        new Set(),
      )?.category,
    ).toBe("MUSIC");
  });

  it("reads the server category list and names a code from it", () => {
    const categories = readCommunionCategories([
      { id: 2, code: "MUSIC", name: "찬양·음악", orderNum: 1 },
      { id: 1, code: "OTHER", name: "기타", orderNum: 2 },
      { id: 3, code: "", name: "빈 코드" },
    ]);
    expect(categories).toEqual([
      { code: "MUSIC", name: "찬양·음악" },
      { code: "OTHER", name: "기타" },
    ]);
    expect(groupCategoryName("MUSIC", categories)).toBe("찬양·음악");
    // 서버 목록이 없을 때는 기본 이름, 그것도 없으면 "기타"
    expect(groupCategoryName("PRAYER")).toBe("기도모임");
    expect(groupCategoryName("UNKNOWN")).toBe("기타");
  });

  it("maps approval statuses PENDING and REJECTED", () => {
    expect(
      mapCommunionOverviewItem({ ...listItem, status: "PENDING" }, new Set())
        ?.status,
    ).toBe("pending");
    expect(
      mapCommunionOverviewItem({ ...listItem, status: "REJECTED" }, new Set())
        ?.status,
    ).toBe("rejected");
    expect(
      mapCommunionOverviewItem({ ...listItem, status: "CANCELED" }, new Set()),
    ).toBeNull();
  });

  it("splits pending join requests from members and reads schedule/location/approval", () => {
    const member = (userId: string, status?: string) => ({
      userId,
      userName: userId,
      joinedAt: "2026-11-19T10:00:00",
      ...(status ? { status } : {}),
    });
    const members = mapCommunionMemberList(
      [member("leader"), member("old"), member("waiting", "PENDING")],
      "leader",
      "leader",
    );
    expect(members.map((m) => [m.userId, m.status])).toEqual([
      ["leader", "approved"],
      ["old", "approved"],
      ["waiting", "pending"],
    ]);
    const detail = mapCommunionDetail(
      {
        ...listItem,
        content: "본문",
        leaderId: "leader",
        schedule: "매주 토요일",
        location: "교회",
        requiresApproval: true,
      },
      [],
      members,
      "leader",
    );
    expect(detail).toMatchObject({
      kind: "group",
      schedule: "매주 토요일",
      location: "교회",
      requiresApproval: true,
      members: ["leader", "old"],
    });
    expect(detail.pendingMembers.map((m) => m.userId)).toEqual(["waiting"]);
  });

  it("marks a volunteer detail as a service", () => {
    expect(
      mapCommunionDetail(
        { ...listItem, type: "VOLUNTEER", leaderId: "leader" },
        [],
        [],
        null,
      ).kind,
    ).toBe("service");
  });

  it("maps volunteer list items without inventing schedule", () => {
    expect(
      mapCommunionServiceItem({
        ...listItem,
        id: 2,
        type: "VOLUNTEER",
        title: "프론트 점검 봉사",
        categoryCode: "OTHER",
      }),
    ).toEqual({
      id: "2",
      name: "프론트 점검 봉사",
      description: "",
      schedule: "",
      location: "",
      currentMembers: 1,
      maxMembers: 5,
      statusLabel: "모집중",
      linkedGroupId: "2",
    });
  });

  it("maps detail membership from leaderId and member ids", () => {
    expect(
      mapCommunionDetail(
        {
          ...listItem,
          content: "라이브 계약 확인용 소모임입니다.",
          leaderId: "frontprobe",
        },
        [],
        [
          {
            userId: "frontprobe",
            userName: "프론트점검",
            joinedLabel: "방금 전",
            isLeader: true,
            isMine: true,
            status: "approved" as const,
          },
        ],
        "frontprobe",
      ),
    ).toMatchObject({
      id: "1",
      description: "라이브 계약 확인용 소모임입니다.",
      category: "HOBBY_CULTURE",
      isLeader: true,
      isJoined: true,
      members: ["프론트점검"],
    });
  });

  it("reads my application status and leader flag from the detail (#350)", () => {
    const detail = (extra: Record<string, unknown>) =>
      mapCommunionDetail(
        { ...listItem, content: "", leaderId: "leader", ...extra },
        [],
        [],
        "me",
      );

    expect(detail({ myMemberStatus: "PENDING" })).toMatchObject({
      myApplicationStatus: "pending",
      isJoined: false,
    });
    expect(detail({ myMemberStatus: "REJECTED" }).myApplicationStatus).toBe(
      "rejected",
    );
    expect(detail({ myMemberStatus: "APPROVED" })).toMatchObject({
      myApplicationStatus: "approved",
      isJoined: true,
    });
    expect(detail({ myMemberStatus: null }).myApplicationStatus).toBeNull();
    expect(detail({ isLeader: true })).toMatchObject({
      isLeader: true,
      isJoined: true,
    });
  });

  it("puts the leader first in detail members", () => {
    const member = (userId: string, isLeader: boolean) => ({
      userId,
      userName: userId,
      joinedLabel: "방금 전",
      isLeader,
      isMine: false,
      status: "approved" as const,
    });
    expect(
      mapCommunionDetail(
        { ...listItem, content: "", leaderId: "leader" },
        [],
        [member("first", false), member("leader", true), member("last", false)],
        null,
      ).members,
    ).toEqual(["leader", "first", "last"]);
  });

  it("marks a notice edited only when updatedAt differs", () => {
    expect(
      mapCommunionNotice({
        id: 1,
        title: "점검 공지 수정",
        content: "라이브 공지 수정 확인입니다.",
        createdAt: "2026-08-13T11:26:07",
        updatedAt: "2026-08-13T11:26:08",
      }),
    ).toMatchObject({
      id: "1",
      isEdited: true,
      preview: "라이브 공지 수정 확인입니다.",
    });
  });

  it("marks the leader from detail leaderId", () => {
    expect(
      mapCommunionMember(
        {
          userId: "frontprobe",
          userName: "프론트점검",
          joinedAt: "2026-08-13T11:26:07",
        },
        "frontprobe",
        "other",
      ),
    ).toMatchObject({
      userId: "frontprobe",
      isLeader: true,
      isMine: false,
    });
  });
});
