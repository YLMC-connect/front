import { AppState, type AppStateStatus } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import {
  MutationCache,
  QueryCache,
  QueryClient,
  defaultShouldDehydrateQuery,
  focusManager,
  onlineManager,
  type Query,
} from "@tanstack/react-query";
import { persistQueryClient } from "@tanstack/react-query-persist-client";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { ApiError } from "./apiClient";
import { reportInvalidResponse } from "./sentry";

export function shouldRetryQuery(
  failureCount: number,
  error: unknown,
): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return false;
  }
  // 시간 초과는 이미 15초를 기다렸으니 한 번만 다시 시도한다(세 번이면 약 50초 동안 로딩만 보인다).
  if (error instanceof ApiError && error.code === "TIMEOUT") {
    return failureCount < 1;
  }
  return failureCount < 2;
}

export const queryClient = new QueryClient({
  // 화면이 오류를 처리해도 서버 응답 형식 오류는 Sentry 에 남긴다 (Sentry 를 켰을 때만).
  queryCache: new QueryCache({
    onError: (error, query) => reportInvalidResponse(error, query.queryKey),
  }),
  mutationCache: new MutationCache({
    onError: (error, _variables, _onMutateResult, mutation) =>
      reportInvalidResponse(error, mutation.options.mutationKey),
  }),
  defaultOptions: {
    queries: {
      retry: shouldRetryQuery,
      staleTime: 1000 * 60 * 5,
    },
    mutations: {
      // 오프라인이어도 멈춰 기다리지 않고 바로 보내서 실패 안내를 보인다. 기본값("online")은
      // 연결될 때까지 저장 버튼이 계속 돌다가 나중에 갑자기 올라가 중복 글이 생긴다.
      networkMode: "always",
    },
  },
});

onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => {
    // 와이파이에 붙었지만 인터넷이 안 되는 경우도 오프라인으로 본다. 아직 모르면(null) 연결로 본다.
    setOnline(
      Boolean(state.isConnected) && state.isInternetReachable !== false,
    );
  }),
);

AppState.addEventListener("change", (status: AppStateStatus) => {
  focusManager.setFocused(status === "active");
});

const persister = createAsyncStoragePersister({
  storage: AsyncStorage,
});

/**
 * 개인정보가 담긴 쿼리. queryKey 앞부분이 이 중 하나와 같으면 기기에 저장하지 않고 메모리에만 둔다.
 */
export const NON_PERSISTED_QUERY_KEY_PREFIXES: readonly (readonly string[])[] =
  [
    ["member"], // 내 정보: 이름·전화번호·이메일·포인트
    ["market", "mine"], // 내 나눔 목록
    ["market", "overview"], // 나눔 목록: 글쓴이 실명
    ["market", "detail"], // 나눔 상세: 글쓴이·댓글 쓴 사람 실명, 댓글 내용
    ["group", "overview", "filtered"], // 소모임·봉사 검색 결과: 내가 찾은 검색어
    ["group", "detail"], // 소모임 상세·회원 목록: 회원 실명, 내 가입 여부
    ["prayer"], // 중보기도 전체: 내 기도방·신청 내역·기도 제목·응답 간증(건강·가정 등 민감한 내용)
    ["mypage"], // 내 활동 내역(글·댓글·소모임)·내 수강 내역
    ["lifeStudy", "overview"], // 내 수료 현황
    ["lifeStudy", "myCompletions"], // 내 수료 기록
    ["lifeStudy", "cohort"], // 기수 상세: 내 신청 여부·출석 관리 권한
    ["lifeStudy", "managedCohorts"], // 내가 담당하는 기수
    ["lifeStudy", "classes"], // 수업일 목록(담당자만 조회)
    ["lifeStudy", "attendance"], // 출석부: 수강생 실명·출석 여부
  ];

function startsWithKey(
  queryKey: readonly unknown[],
  prefix: readonly string[],
) {
  return prefix.every((part, index) => queryKey[index] === part);
}

export function shouldPersistQuery(query: Query): boolean {
  if (!defaultShouldDehydrateQuery(query)) return false;
  return !NON_PERSISTED_QUERY_KEY_PREFIXES.some((prefix) =>
    startsWithKey(query.queryKey, prefix),
  );
}

/** 메모리 캐시와 기기에 저장된 캐시를 모두 지운다. 로그아웃·세션 만료·새 로그인 때 쓴다. */
export async function clearQueryCache() {
  queryClient.clear();
  await persister.removeClient();
}

persistQueryClient({
  queryClient,
  persister,
  buster: "private-excluded-v5",
  maxAge: 1000 * 60 * 60 * 24,
  dehydrateOptions: {
    shouldDehydrateQuery: shouldPersistQuery,
  },
});
