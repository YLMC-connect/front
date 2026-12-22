import { ApiError } from "../apiClient";
import { isQueryFailed } from "../queryState";

const apiError = (status: number) =>
  new ApiError({ code: "X", message: "x", status });

describe("isQueryFailed", () => {
  it("fails when nothing was loaded", () => {
    expect(
      isQueryFailed({ isError: true, data: undefined, error: apiError(0) }),
    ).toBe(true);
  });

  it.each([0, 500, 503])(
    "keeps loaded data when a refresh fails with %s",
    (status) => {
      expect(
        isQueryFailed({ isError: true, data: [], error: apiError(status) }),
      ).toBe(false);
    },
  );

  it.each([403, 404, 410])(
    "drops loaded data when the server says it is gone (%s)",
    (status) => {
      expect(
        isQueryFailed({ isError: true, data: {}, error: apiError(status) }),
      ).toBe(true);
    },
  );
});
