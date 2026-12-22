import { createApiClient } from "../apiClient";

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: jest.fn().mockResolvedValue(JSON.stringify(body)),
  } as unknown as Response;
}

describe("apiClient", () => {
  it("unwraps successful API response data", async () => {
    const fetchImpl = jest.fn().mockResolvedValue(
      jsonResponse({
        code: "SUCCESS",
        message: "정상 처리되었습니다.",
        data: { id: 1 },
      }),
    );
    const client = createApiClient({
      baseUrl: "https://api.example.com/",
      fetchImpl,
    });

    await expect(
      client.request<{ id: number }>("/api/items/1"),
    ).resolves.toEqual({ id: 1 });
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://api.example.com/api/items/1",
      expect.objectContaining({
        headers: expect.objectContaining({ Accept: "application/json" }),
      }),
    );
  });

  it("adds the stored access token to authenticated requests", async () => {
    const fetchImpl = jest
      .fn()
      .mockResolvedValue(
        jsonResponse({ code: "SUCCESS", message: "성공", data: null }),
      );
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetchImpl,
      getAccessToken: jest.fn().mockResolvedValue("access-token"),
    });

    await client.request("/api/member/me");

    expect(fetchImpl).toHaveBeenCalledWith(
      "https://api.example.com/api/member/me",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer access-token",
        }),
      }),
    );
  });

  it("does not read or send a token for public requests", async () => {
    const getAccessToken = jest.fn().mockResolvedValue("access-token");
    const fetchImpl = jest
      .fn()
      .mockResolvedValue(
        jsonResponse({ code: "SUCCESS", message: "성공", data: null }),
      );
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetchImpl,
      getAccessToken,
    });

    await client.request("/api/auth/login", { auth: false });

    expect(getAccessToken).not.toHaveBeenCalled();
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://api.example.com/api/auth/login",
      expect.objectContaining({
        headers: expect.not.objectContaining({
          Authorization: expect.anything(),
        }),
      }),
    );
  });

  it("throws an ApiError for a documented API error response", async () => {
    const fetchImpl = jest.fn().mockResolvedValue(
      jsonResponse(
        {
          code: "MEM006",
          message: "비밀번호가 일치하지 않습니다.",
          data: null,
        },
        401,
      ),
    );
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetchImpl,
    });

    await expect(
      client.request("/api/auth/login", { auth: false }),
    ).rejects.toMatchObject({
      name: "ApiError",
      code: "MEM006",
      status: 401,
      message: "비밀번호가 일치하지 않습니다.",
    });
  });

  it("returns raw JSON when format is json", async () => {
    const fetchImpl = jest.fn().mockResolvedValue(
      jsonResponse({
        accessToken: "access",
        refreshToken: "refresh",
        userId: "ylmc",
        userName: "열린문",
      }),
    );
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetchImpl,
    });

    await expect(
      client.request("/api/auth/login", { auth: false, format: "json" }),
    ).resolves.toEqual({
      accessToken: "access",
      refreshToken: "refresh",
      userId: "ylmc",
      userName: "열린문",
    });
  });

  it("maps non-envelope json errors without exposing a guessed code", async () => {
    const fetchImpl = jest
      .fn()
      .mockResolvedValue(
        jsonResponse({ message: "비밀번호가 일치하지 않습니다." }, 401),
      );
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetchImpl,
    });

    await expect(
      client.request("/api/auth/login", { auth: false, format: "json" }),
    ).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
      status: 401,
    });
  });

  it("rejects a response that does not follow the common envelope", async () => {
    const fetchImpl = jest
      .fn()
      .mockResolvedValue(jsonResponse({ accessToken: "guess" }));
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetchImpl,
    });

    await expect(
      client.request("/api/auth/login", { auth: false }),
    ).rejects.toEqual(
      expect.objectContaining({
        code: "INVALID_RESPONSE",
        status: 200,
      }),
    );
  });

  it("keeps the JSON parse error as the cause of INVALID_RESPONSE", async () => {
    const fetchImpl = jest.fn().mockResolvedValue({
      ok: false,
      status: 502,
      text: jest.fn().mockResolvedValue("<html>Bad Gateway</html>"),
    });
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetchImpl,
    });

    await expect(client.request("/api/member/me")).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
      status: 502,
      cause: expect.any(SyntaxError),
    });
  });

  it("rejects a common response without the data field", async () => {
    const fetchImpl = jest
      .fn()
      .mockResolvedValue(jsonResponse({ code: "SUCCESS", message: "성공" }));
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetchImpl,
    });

    await expect(client.request("/api/member/me")).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
      status: 200,
    });
  });

  it("normalizes transport failures as a network ApiError", async () => {
    const cause = new Error("Unsupported FormDataPart implementation");
    const fetchImpl = jest.fn().mockRejectedValue(cause);
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetchImpl,
    });
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});

    await expect(client.request("/api/member/me")).rejects.toMatchObject({
      name: "ApiError",
      code: "NETWORK_ERROR",
      message: "네트워크 연결을 확인해주세요.",
      status: 0,
      cause,
    });
    if (__DEV__) {
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining(
          "GET https://api.example.com/api/member/me 요청 실패: Error: Unsupported FormDataPart implementation",
        ),
      );
    }
    warn.mockRestore();
  });

  it("shares one refresh and retries concurrent 401 requests once", async () => {
    let accessToken = "expired-access-token";
    let releaseRefresh: (() => void) | undefined;
    const refreshGate = new Promise<void>((resolve) => {
      releaseRefresh = resolve;
    });
    const refreshAuth = jest.fn(async () => {
      await refreshGate;
      accessToken = "refreshed-access-token";
    });
    const fetchImpl = jest.fn(
      async (_url: RequestInfo | URL, init?: RequestInit) => {
        const headers = init?.headers as Record<string, string>;
        if (headers.Authorization === "Bearer expired-access-token") {
          return jsonResponse(
            { code: "AUTH001", message: "만료된 토큰입니다.", data: null },
            401,
          );
        }

        return jsonResponse({
          code: "SUCCESS",
          message: "성공",
          data: { ok: true },
        });
      },
    );
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetchImpl,
      getAccessToken: async () => accessToken,
      refreshAuth,
    });

    const requests = [
      client.request("/api/items/1"),
      client.request("/api/items/2"),
    ];
    await Promise.resolve();
    releaseRefresh?.();

    await expect(Promise.all(requests)).resolves.toEqual([
      { ok: true },
      { ok: true },
    ]);
    expect(refreshAuth).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledTimes(4);
  });

  it.each([
    ["the security filter blocks the token", { status: 403 }, 1],
    [
      "the member lacks permission",
      { code: "COM003", message: "권한이 없습니다.", data: null },
      0,
    ],
  ])("handles 403 when %s", async (_, body, refreshes) => {
    const refreshAuth = jest.fn().mockRejectedValue(new Error("expired"));
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetchImpl: jest.fn().mockResolvedValue(jsonResponse(body, 403)),
      refreshAuth,
    });

    await expect(client.request("/api/member/me")).rejects.toMatchObject({
      status: 403,
    });
    expect(refreshAuth).toHaveBeenCalledTimes(refreshes);
  });

  it("runs auth failure cleanup when refresh fails", async () => {
    const refreshAuth = jest.fn().mockRejectedValue(new Error("expired"));
    const onAuthFailure = jest
      .fn()
      .mockRejectedValue(new Error("cleanup failed"));
    const fetchImpl = jest
      .fn()
      .mockResolvedValue(
        jsonResponse(
          { code: "AUTH001", message: "만료된 토큰입니다.", data: null },
          401,
        ),
      );
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetchImpl,
      refreshAuth,
      onAuthFailure,
    });

    await expect(client.request("/api/member/me")).rejects.toMatchObject({
      code: "AUTH001",
      status: 401,
    });
    expect(refreshAuth).toHaveBeenCalledTimes(1);
    expect(onAuthFailure).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("does not refresh public requests that return 401", async () => {
    const refreshAuth = jest.fn().mockResolvedValue(undefined);
    const fetchImpl = jest.fn().mockResolvedValue(
      jsonResponse(
        {
          code: "MEM006",
          message: "비밀번호가 일치하지 않습니다.",
          data: null,
        },
        401,
      ),
    );
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetchImpl,
      refreshAuth,
    });

    await expect(
      client.request("/api/auth/login", { auth: false }),
    ).rejects.toMatchObject({ code: "MEM006", status: 401 });
    expect(refreshAuth).not.toHaveBeenCalled();
  });
  describe("timeout", () => {
    /** signal 이 끊기면 AbortError 로 실패하는 fetch */
    function hangingFetch() {
      return jest.fn(
        (_url: string, init: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            const fail = () => {
              const error = new Error("Aborted");
              error.name = "AbortError";
              reject(error);
            };
            if (init.signal?.aborted) fail();
            else init.signal?.addEventListener("abort", fail);
          }),
      );
    }

    afterEach(() => jest.useRealTimers());

    it("fails with TIMEOUT when the server does not answer in time", async () => {
      jest.useFakeTimers();
      const client = createApiClient({
        baseUrl: "https://api.example.com",
        fetchImpl: hangingFetch() as unknown as typeof fetch,
        timeoutMs: 1000,
      });

      const result = client.request("/api/slow");
      const assertion = expect(result).rejects.toMatchObject({
        name: "ApiError",
        code: "TIMEOUT",
        status: 0,
      });
      await jest.advanceTimersByTimeAsync(1000);
      await assertion;
    });

    it("uses the per-request timeout over the client default", async () => {
      jest.useFakeTimers();
      const client = createApiClient({
        baseUrl: "https://api.example.com",
        fetchImpl: hangingFetch() as unknown as typeof fetch,
        timeoutMs: 1000,
      });

      let settled = false;
      const result = client
        .request("/api/upload", { timeoutMs: 5000 })
        .catch((error: unknown) => {
          settled = true;
          throw error;
        });
      const assertion = expect(result).rejects.toMatchObject({
        code: "TIMEOUT",
      });
      await jest.advanceTimersByTimeAsync(1000);
      expect(settled).toBe(false);

      await jest.advanceTimersByTimeAsync(4000);
      await assertion;
    });

    it("passes a caller cancel through without turning it into an ApiError", async () => {
      const client = createApiClient({
        baseUrl: "https://api.example.com",
        fetchImpl: hangingFetch() as unknown as typeof fetch,
      });
      const controller = new AbortController();

      const result = client.request("/api/items", {
        signal: controller.signal,
      });
      controller.abort();

      await expect(result).rejects.toMatchObject({ name: "AbortError" });
    });
  });
});
