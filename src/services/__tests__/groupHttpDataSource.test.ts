import { createHttpGroupDataSource } from "../groupHttpDataSource";

describe("httpGroupDataSource", () => {
  function setup() {
    const request = jest.fn();
    const dataSource = createHttpGroupDataSource({
      client: { request },
      getCurrentUserId: () => "frontprobe",
    });
    return { request, dataSource };
  }

  it("loads small groups and volunteer lists separately", async () => {
    const { request, dataSource } = setup();
    request.mockImplementation(async (path: string) => {
      if (
        path.includes("type=SMALL_GROUP") &&
        path.startsWith("/api/communion?")
      ) {
        return {
          content: [
            {
              id: 1,
              type: "SMALL_GROUP",
              title: "프론트 점검 소모임",
              categoryCode: "HOBBY_CULTURE",
              maxParticipants: 5,
              currentParticipants: 1,
              status: "RECRUITING",
              leaderName: "프론트점검",
              createdAt: "2026-08-13T11:26:07",
            },
          ],
          hasNext: false,
          nextCursor: null,
        };
      }
      if (path.startsWith("/api/communion?type=VOLUNTEER")) {
        return {
          content: [
            {
              id: 2,
              type: "VOLUNTEER",
              title: "프론트 점검 봉사",
              categoryCode: "OTHER",
              maxParticipants: 8,
              currentParticipants: 1,
              status: "RECRUITING",
              leaderName: "프론트점검",
              createdAt: "2026-08-13T11:26:08",
            },
          ],
          hasNext: false,
          nextCursor: null,
        };
      }
      if (path.startsWith("/api/communion/my?type=SMALL_GROUP")) {
        return {
          content: [
            {
              id: 1,
              type: "SMALL_GROUP",
              title: "프론트 점검 소모임",
              categoryCode: "HOBBY_CULTURE",
              maxParticipants: 5,
              currentParticipants: 1,
              status: "RECRUITING",
              leaderName: "프론트점검",
              createdAt: "2026-08-13T11:26:07",
            },
          ],
          hasNext: false,
          nextCursor: null,
        };
      }
      return { content: [], hasNext: false, nextCursor: null };
    });

    await expect(dataSource.getOverviewPage()).resolves.toMatchObject({
      groups: [
        expect.objectContaining({
          id: "1",
          category: "HOBBY_CULTURE",
        }),
      ],
      services: [
        expect.objectContaining({ id: "2", linkedGroupId: "2", schedule: "" }),
      ],
      myGroups: [expect.objectContaining({ id: "1" })],
      hasNext: false,
      nextCursor: null,
    });
  });

  it("keeps pending/rejected communions out of public lists and shows them in my lists", async () => {
    const { request, dataSource } = setup();
    const item = (id: number, type: string, status: string) => ({
      id,
      type,
      title: `모임 ${id}`,
      categoryCode: "HOBBY_CULTURE",
      maxParticipants: 5,
      currentParticipants: 1,
      status,
      leaderName: "프론트점검",
      createdAt: "2026-11-19T10:00:00",
    });
    request.mockImplementation(async (path: string) => {
      const page = (content: unknown[]) => ({
        content,
        hasNext: false,
        nextCursor: null,
      });
      if (
        path.startsWith("/api/communion?") &&
        path.includes("type=SMALL_GROUP")
      ) {
        return page([
          item(1, "SMALL_GROUP", "RECRUITING"),
          item(3, "SMALL_GROUP", "PENDING"),
        ]);
      }
      if (path.startsWith("/api/communion/my?type=SMALL_GROUP")) {
        return page([
          item(3, "SMALL_GROUP", "PENDING"),
          item(4, "SMALL_GROUP", "REJECTED"),
        ]);
      }
      if (path.startsWith("/api/communion/my?type=VOLUNTEER")) {
        return page([
          item(5, "VOLUNTEER", "RECRUITING"),
          item(6, "VOLUNTEER", "PENDING"),
        ]);
      }
      return page([]);
    });

    const overview = await dataSource.getOverviewPage();
    expect(overview.groups.map((g) => g.id)).toEqual(["1"]);
    expect(overview.myGroups.map((g) => [g.id, g.status])).toEqual([
      ["3", "pending"],
      ["4", "rejected"],
    ]);
    expect(overview.myServices.map((g) => [g.id, g.status])).toEqual([
      ["5", "open"],
      ["6", "pending"],
    ]);
  });

  it("filters groups and volunteers on the server (#313)", async () => {
    const { request, dataSource } = setup();
    const item = (id: number, type: string, status: string) => ({
      id,
      type,
      title: `모임 ${id}`,
      categoryCode: "PRAYER",
      maxParticipants: 5,
      currentParticipants: 1,
      status,
      leaderName: "프론트점검",
      createdAt: "2026-11-19T10:00:00",
    });
    request.mockResolvedValueOnce({
      content: [
        item(1, "SMALL_GROUP", "RECRUITING"),
        item(2, "SMALL_GROUP", "PENDING"),
      ],
      hasNext: true,
      nextCursor: 1,
    });
    const groups = await dataSource.getFilteredPage({
      kind: "group",
      category: "PRAYER",
      keyword: "새벽",
      lastId: 9,
    });
    expect(groups.groups.map((group) => group.id)).toEqual(["1"]);
    expect(groups).toMatchObject({
      services: [],
      hasNext: true,
      nextCursor: 1,
    });

    request.mockResolvedValueOnce({
      content: [item(3, "VOLUNTEER", "RECRUITING")],
      hasNext: false,
    });
    const services = await dataSource.getFilteredPage({
      kind: "service",
      keyword: "주차",
    });
    expect(services.services.map((service) => service.id)).toEqual(["3"]);

    const queries = request.mock.calls.map(([path]) =>
      Object.fromEntries(new URLSearchParams(String(path).split("?")[1])),
    );
    expect(queries).toEqual([
      {
        size: "20",
        type: "SMALL_GROUP",
        lastId: "9",
        categoryCode: "PRAYER",
        keyword: "새벽",
      },
      { size: "20", type: "VOLUNTEER", keyword: "주차" },
    ]);
  });

  it("asks only for the next page of groups after the first page", async () => {
    const { request, dataSource } = setup();
    request.mockResolvedValue({
      content: [],
      hasNext: false,
      nextCursor: null,
    });

    await dataSource.getOverviewPage({ lastId: 20 });

    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][0]).toContain("lastId=20");
  });

  it("creates a small group with schedule, location, and approval (#301 #317)", async () => {
    const { request, dataSource } = setup();
    request.mockImplementation(async (path: string, options) => {
      if (path === "/api/communion" && options?.method === "POST") {
        expect(JSON.parse(String(options.body))).toEqual({
          type: "SMALL_GROUP",
          title: "프론트 점검 소모임",
          content: "라이브 계약 확인용 소모임입니다.",
          categoryCode: "HOBBY_CULTURE",
          maxParticipants: 5,
          schedule: "매주 토요일 오후 2시",
          location: "비전센터 3층 카페",
          requiresApproval: true,
        });
        return 1;
      }
      if (path === "/api/communion/1") {
        return {
          id: 1,
          type: "SMALL_GROUP",
          title: "프론트 점검 소모임",
          content: "라이브 계약 확인용 소모임입니다.",
          categoryCode: "HOBBY_CULTURE",
          maxParticipants: 5,
          currentParticipants: 1,
          status: "RECRUITING",
          leaderId: "frontprobe",
          leaderName: "프론트점검",
          createdAt: "2026-08-13T11:26:07",
        };
      }
      if (path === "/api/communion/1/members") {
        return [
          {
            userId: "frontprobe",
            userName: "프론트점검",
            joinedAt: "2026-08-13T11:26:07",
          },
        ];
      }
      return [];
    });

    await expect(
      dataSource.createGroup({
        name: "프론트 점검 소모임",
        description: "라이브 계약 확인용 소모임입니다.",
        category: "HOBBY_CULTURE",
        maxMembers: 5,
        schedule: "매주 토요일 오후 2시",
        location: "비전센터 3층 카페",
        requiresApproval: true,
      }),
    ).resolves.toMatchObject({
      id: "1",
      isLeader: true,
      isJoined: true,
    });
  });

  it("searches desired manager candidates by full name", async () => {
    const { request, dataSource } = setup();
    request.mockResolvedValue([
      { userId: "u1", userName: "홍길동", mokjangName: "은혜목장" },
      { userId: "u2", userName: "홍길동B", mokjangName: null },
      { userName: "id 없음" },
    ]);

    await expect(dataSource.searchManagerCandidates("홍길동")).resolves.toEqual(
      [
        { userId: "u1", userName: "홍길동", mokjangName: "은혜목장" },
        { userId: "u2", userName: "홍길동B", mokjangName: "" },
      ],
    );
    expect(request).toHaveBeenCalledWith(
      `/api/communion/manager-candidates?name=${encodeURIComponent("홍길동")}`,
    );
  });

  it.each([
    [
      {
        kind: "member" as const,
        userId: "u1",
        userName: "홍길동",
        mokjangName: "은혜목장",
      },
      { desiredManagerId: "u1" },
    ],
    [
      { kind: "name" as const, name: " 홍길동 " },
      { desiredManagerName: "홍길동" },
    ],
    [null, {}],
  ])(
    "sends the desired manager on create (%#)",
    async (desiredManager, expected) => {
      const { request, dataSource } = setup();
      let body: Record<string, unknown> = {};
      request.mockImplementation(async (path: string, options) => {
        if (path === "/api/communion" && options?.method === "POST") {
          body = JSON.parse(String(options.body));
          return null;
        }
        return [];
      });

      await expect(
        dataSource.createGroup({
          name: "새 소모임",
          description: "함께 말씀을 나눠요.",
          category: "OTHER",
          maxMembers: 5,
          schedule: "",
          location: "",
          requiresApproval: false,
          desiredManager,
        }),
      ).rejects.toThrow();
      expect(body).toMatchObject(expected);
      expect("desiredManagerId" in body).toBe("desiredManagerId" in expected);
      expect("desiredManagerName" in body).toBe(
        "desiredManagerName" in expected,
      );
    },
  );

  it("creates a volunteer when opened from the service tab", async () => {
    const { request, dataSource } = setup();
    request.mockImplementation(async (path: string, options) => {
      if (path === "/api/communion" && options?.method === "POST") return 9;
      if (path === "/api/communion/9") {
        return {
          id: 9,
          type: "VOLUNTEER",
          title: "주차 봉사",
          content: "주일 주차 안내 봉사입니다.",
          categoryCode: "OTHER",
          maxParticipants: 5,
          currentParticipants: 1,
          status: "RECRUITING",
          leaderId: "frontprobe",
          leaderName: "프론트점검",
          createdAt: "2026-08-13T11:26:07",
        };
      }
      return [];
    });

    await dataSource.createGroup({
      name: "주차 봉사",
      description: "주일 주차 안내 봉사입니다.",
      category: "OTHER",
      maxMembers: 5,
      schedule: "",
      location: "",
      requiresApproval: false,
      kind: "service",
    });

    const post = request.mock.calls.find(
      ([path, options]) =>
        path === "/api/communion" && options?.method === "POST",
    );
    expect(JSON.parse(post?.[1].body).type).toBe("VOLUNTEER");
  });

  it("creates a notice from the returned id", async () => {
    const { request, dataSource } = setup();
    request.mockResolvedValue(1);

    await expect(
      dataSource.createNotice({
        groupId: "1",
        title: "점검 공지",
        content: "라이브 공지 확인입니다.",
      }),
    ).resolves.toMatchObject({
      id: "1",
      title: "점검 공지",
      isEdited: false,
    });
    expect(request).toHaveBeenCalledWith(
      "/api/communion/1/notices",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("joins then reloads detail", async () => {
    const { request, dataSource } = setup();
    request.mockImplementation(async (path: string, options) => {
      if (path === "/api/communion/4/join" && options?.method === "POST") {
        return null;
      }
      if (path === "/api/communion/4") {
        return {
          id: 4,
          type: "SMALL_GROUP",
          title: "화요 새벽기도회",
          content: "함께 기도합니다.",
          categoryCode: "PRAYER",
          maxParticipants: 50,
          currentParticipants: 33,
          status: "RECRUITING",
          leaderId: "leader-1",
          leaderName: "소모임장",
          createdAt: "2026-08-13T11:26:07",
        };
      }
      if (path === "/api/communion/4/members") {
        return [
          {
            userId: "frontprobe",
            userName: "프론트점검",
            joinedAt: "2026-08-13T11:26:07",
          },
        ];
      }
      return [];
    });

    await expect(dataSource.joinGroup("4")).resolves.toMatchObject({
      id: "4",
      isJoined: true,
    });
    expect(request).toHaveBeenCalledWith(
      "/api/communion/4/join",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("leaves then reloads detail", async () => {
    const { request, dataSource } = setup();
    request.mockImplementation(async (path: string, options) => {
      if (path === "/api/communion/4/leave" && options?.method === "DELETE") {
        return null;
      }
      if (path === "/api/communion/4") {
        return {
          id: 4,
          type: "SMALL_GROUP",
          title: "화요 새벽기도회",
          content: "함께 기도합니다.",
          categoryCode: "PRAYER",
          maxParticipants: 50,
          currentParticipants: 32,
          status: "RECRUITING",
          leaderId: "leader-1",
          leaderName: "소모임장",
          createdAt: "2026-08-13T11:26:07",
        };
      }
      return [];
    });

    await expect(dataSource.leaveGroup("4")).resolves.toMatchObject({
      id: "4",
      isJoined: false,
    });
    expect(request).toHaveBeenCalledWith(
      "/api/communion/4/leave",
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("asks for a category instead of sending an empty code", async () => {
    const { dataSource } = setup();
    await expect(
      dataSource.createGroup({
        name: "카풀",
        description: "주일 카풀 모임입니다.",
        category: " ",
        maxMembers: 4,
        schedule: "",
        location: "",
        requiresApproval: false,
      }),
    ).rejects.toThrow("카테고리를 골라주세요.");
  });

  it("loads the user category list", async () => {
    const { request, dataSource } = setup();
    request.mockResolvedValueOnce([
      { id: 1, code: "HOBBY_CULTURE", name: "취미·문화", orderNum: 1 },
    ]);
    await expect(dataSource.getCategories()).resolves.toEqual([
      { code: "HOBBY_CULTURE", name: "취미·문화" },
    ]);
    expect(request).toHaveBeenCalledWith("/api/communion/categories");
  });

  it("updates communion with PUT /api/communion/{id}", async () => {
    const { request, dataSource } = setup();
    request.mockImplementation(async (path: string, options) => {
      if (path === "/api/communion/1" && options?.method === "PUT") {
        expect(JSON.parse(String(options.body))).toEqual({
          title: "수정된 소모임",
          content: "수정된 설명입니다.",
          categoryCode: "HOBBY_CULTURE",
          maxParticipants: 10,
          // 수정은 비운 일정도 빈 글자로 보내 지운다
          schedule: "",
          location: "교회 로비",
          requiresApproval: false,
        });
        return null;
      }
      if (path === "/api/communion/1") {
        return {
          id: 1,
          type: "SMALL_GROUP",
          title: "수정된 소모임",
          content: "수정된 설명입니다.",
          categoryCode: "HOBBY_CULTURE",
          maxParticipants: 10,
          currentParticipants: 1,
          status: "RECRUITING",
          leaderId: "frontprobe",
          leaderName: "프론트점검",
          createdAt: "2026-08-13T11:26:07",
        };
      }
      if (path === "/api/communion/1/members") {
        return [];
      }
      return null;
    });

    const updated = await dataSource.updateGroup({
      groupId: "1",
      name: "수정된 소모임",
      description: "수정된 설명입니다.",
      category: "HOBBY_CULTURE",
      maxMembers: 10,
      schedule: "",
      location: "교회 로비",
      requiresApproval: false,
    });
    expect(updated).toMatchObject({
      id: "1",
      name: "수정된 소모임",
      maxMembers: 10,
    });
  });

  it("deletes communion with DELETE /api/communion/{id}", async () => {
    const { request, dataSource } = setup();
    request.mockResolvedValue(null);

    await dataSource.deleteGroup("1");
    expect(request).toHaveBeenCalledWith("/api/communion/1", {
      method: "DELETE",
    });
  });

  it("kicks communion member with DELETE /api/communion/{id}/kick/{targetUserId}", async () => {
    const { request, dataSource } = setup();
    request.mockResolvedValue(null);

    await dataSource.kickMember({
      groupId: "1",
      targetUserId: "user-2",
    });
    expect(request).toHaveBeenCalledWith("/api/communion/1/kick/user-2", {
      method: "DELETE",
    });
  });

  it("approves or rejects a join request with PUT .../members/{userId}/status", async () => {
    const { request, dataSource } = setup();
    request.mockResolvedValue(null);

    await dataSource.updateMemberStatus({
      groupId: "3",
      targetUserId: "applicant",
      status: "approved",
    });
    await dataSource.updateMemberStatus({
      groupId: "3",
      targetUserId: "applicant",
      status: "rejected",
    });

    expect(request).toHaveBeenNthCalledWith(
      1,
      "/api/communion/3/members/applicant/status",
      { method: "PUT", body: JSON.stringify({ status: "APPROVED" }) },
    );
    expect(request).toHaveBeenNthCalledWith(
      2,
      "/api/communion/3/members/applicant/status",
      { method: "PUT", body: JSON.stringify({ status: "REJECTED" }) },
    );
  });

  it("transfers the leader with PUT /api/communion/{id}/leader", async () => {
    const { request, dataSource } = setup();
    request.mockResolvedValue(null);

    await dataSource.transferLeader({
      groupId: "1",
      newLeaderUserId: "user-2",
    });
    expect(request).toHaveBeenCalledWith("/api/communion/1/leader", {
      method: "PUT",
      body: JSON.stringify({ newLeaderUserId: "user-2" }),
    });
  });

  it("updates communion status with PUT /api/communion/{id}/status", async () => {
    const { request, dataSource } = setup();
    request.mockImplementation(async (path: string, options) => {
      if (path === "/api/communion/1/status" && options?.method === "PUT") {
        expect(JSON.parse(String(options.body))).toEqual({
          status: "COMPLETED",
        });
        return null;
      }
      if (path === "/api/communion/1") {
        return {
          id: 1,
          type: "SMALL_GROUP",
          title: "소모임",
          content: "설명",
          categoryCode: "HOBBY_CULTURE",
          maxParticipants: 10,
          currentParticipants: 10,
          status: "COMPLETED",
          leaderId: "frontprobe",
          leaderName: "프론트점검",
          createdAt: "2026-08-13T11:26:07",
        };
      }
      if (path === "/api/communion/1/members") {
        return [];
      }
      return null;
    });

    const updated = await dataSource.updateGroupStatus({
      groupId: "1",
      status: "closed",
    });
    expect(updated).toMatchObject({
      id: "1",
      status: "closed",
    });
  });
});
