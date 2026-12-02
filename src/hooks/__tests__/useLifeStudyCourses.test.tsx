import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { queryKeys } from "../../lib/queryKeys";
import * as lifeStudyService from "../../services/lifeStudyService";
import { renderHookWithClient } from "../../test/renderHookWithClient";
import { createTestQueryClient } from "../../test/renderWithClient";
import {
  useApplyLifeStudyCohort,
  useLifeStudyCohortDetail,
} from "../useLifeStudyCourses";

jest.mock("../../services/lifeStudyService", () => ({
  applyLifeStudyCohort: jest.fn(),
  fetchLifeStudyCohortDetail: jest.fn(),
  fetchLifeStudyCourses: jest.fn(),
  fetchLifeStudyOverview: jest.fn(),
}));

const service = jest.mocked(lifeStudyService);
const input = { attendType: "OFFLINE" } as never;

beforeEach(() => {
  jest.clearAllMocks();
});

describe("useApplyLifeStudyCohort", () => {
  it("기수 id 와 입력을 넘기고 삶공부 전체와 내 수강을 무효화한다", async () => {
    service.applyLifeStudyCohort.mockResolvedValue(undefined as never);
    const { result, invalidatedKeys } = renderHookWithClient(() =>
      useApplyLifeStudyCohort(),
    );

    await act(() => result.current.mutateAsync({ cohortId: 12, input }));

    expect(service.applyLifeStudyCohort).toHaveBeenCalledWith(12, input);
    expect(invalidatedKeys()).toEqual([
      queryKeys.lifeStudy.all,
      queryKeys.mypage.lifeStudies(),
    ]);
  });

  it("실패하면 에러를 전달하고 캐시를 무효화하지 않는다", async () => {
    const error = new Error("정원이 가득 찼습니다.");
    service.applyLifeStudyCohort.mockRejectedValue(error);
    const { result, queryClient, invalidatedKeys } = renderHookWithClient(() =>
      useApplyLifeStudyCohort(),
    );
    queryClient.setQueryData(queryKeys.lifeStudy.cohortDetail("12"), {
      id: "12",
    });

    await act(async () => {
      await expect(
        result.current.mutateAsync({ cohortId: "12", input }),
      ).rejects.toBe(error);
    });

    expect(result.current.error).toBe(error);
    expect(invalidatedKeys()).toEqual([]);
    expect(
      queryClient.getQueryState(queryKeys.lifeStudy.cohortDetail("12"))
        ?.isInvalidated,
    ).toBe(false);
  });
});

describe("useLifeStudyCohortDetail", () => {
  it("캐시에 신청 완료가 남아 있어도 화면에 들어오면 다시 받아 바뀐 신청 여부를 보인다", async () => {
    service.fetchLifeStudyCohortDetail.mockResolvedValue({
      id: "12",
      applied: false,
    } as never);
    // 앱과 같이 기본 staleTime 5분: 방금 받은 캐시도 다시 받는지 본다
    const queryClient = createTestQueryClient();
    queryClient.setDefaultOptions({
      queries: { retry: false, staleTime: 1000 * 60 * 5 },
    });
    queryClient.setQueryData(queryKeys.lifeStudy.cohortDetail("12"), {
      id: "12",
      applied: true,
    });

    const { result } = renderHook(() => useLifeStudyCohortDetail("12"), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      ),
    });

    await waitFor(() =>
      expect(result.current.data).toEqual({ id: "12", applied: false }),
    );
    expect(service.fetchLifeStudyCohortDetail).toHaveBeenCalledWith("12");
  });
});
