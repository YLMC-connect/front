import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useMemo } from "react";
import { queryKeys } from "../lib/queryKeys";
import {
  createGroup,
  createGroupNotice,
  searchGroupManagerCandidates,
  deleteGroup,
  deleteGroupNotice,
  fetchGroupCategories,
  fetchGroupDetail,
  fetchGroupFilteredPage,
  fetchGroupOverviewPage,
  joinGroup,
  kickGroupMember,
  transferGroupLeader,
  leaveGroup,
  cancelGroupApplication,
  updateGroup,
  updateGroupNotice,
  updateGroupMemberStatus,
  updateGroupStatus,
  type GroupListKind,
} from "../services/groupService";
import type {
  GroupDetail,
  GroupInput,
  GroupNoticeInput,
  GroupNoticeUpdateInput,
  GroupMemberStatusInput,
  GroupRecruitStatus,
  GroupUpdateInput,
} from "../types/group";
import { useFirstPageRefresh } from "./useFirstPageRefresh";
import { invalidateMyActivity } from "./useMyPageActivity";

/** 다음 쪽 커서. 서버가 같은 커서를 되풀이하면 끝으로 본다. */
function nextCursorOf(
  lastPage: { hasNext: boolean; nextCursor?: number | null },
  lastCursor: number | undefined,
) {
  return lastPage.hasNext &&
    lastPage.nextCursor != null &&
    lastPage.nextCursor !== lastCursor
    ? lastPage.nextCursor
    : undefined;
}

export function useGroupOverview() {
  const query = useInfiniteQuery({
    queryKey: queryKeys.group.overview(),
    queryFn: ({ pageParam }) => fetchGroupOverviewPage({ lastId: pageParam }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage, _pages, lastCursor) =>
      nextCursorOf(lastPage, lastCursor),
  });

  const allGroups = useMemo(
    () => query.data?.pages.flatMap((page) => page.groups) ?? [],
    [query.data],
  );

  const services = useMemo(
    () => query.data?.pages[0]?.services ?? [],
    [query.data],
  );

  const myGroups = useMemo(
    () => query.data?.pages[0]?.myGroups ?? [],
    [query.data],
  );

  const myServices = useMemo(
    () => query.data?.pages[0]?.myServices ?? [],
    [query.data],
  );

  const refresh = useFirstPageRefresh(
    queryKeys.group.overview(),
    query.refetch,
  );

  return {
    ...query,
    refresh,
    data: query.data
      ? {
          groups: allGroups,
          services,
          myGroups,
          myServices,
        }
      : undefined,
  };
}

/** 카테고리·검색어로 거른 소모임·봉사 목록. 서버가 거르므로 받은 순서 그대로 보인다. */
export function useGroupFilteredList({
  kind,
  category,
  keyword,
  enabled,
}: {
  kind: GroupListKind;
  category?: string;
  keyword?: string;
  enabled: boolean;
}) {
  const queryKey = queryKeys.group.filteredList(kind, category, keyword);
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) =>
      fetchGroupFilteredPage({ kind, lastId: pageParam, category, keyword }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage, _pages, lastCursor) =>
      nextCursorOf(lastPage, lastCursor),
    enabled,
  });
  const data = useMemo(
    () =>
      query.data && {
        groups: query.data.pages.flatMap((page) => page.groups),
        services: query.data.pages.flatMap((page) => page.services),
      },
    [query.data],
  );
  const refresh = useFirstPageRefresh(queryKey, query.refetch);
  return { ...query, refresh, data };
}

/** 희망 담당자 검색. [검색] 버튼을 누를 때만 보내므로 mutation 으로 둔다(입력마다 묻지 않는다). */
export function useSearchGroupManagerCandidates() {
  return useMutation({
    mutationFn: (name: string) => searchGroupManagerCandidates(name),
  });
}

export function useCreateGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: GroupInput) => createGroup(input),
    onSuccess: (detail) => {
      queryClient.setQueryData<GroupDetail>(
        queryKeys.group.detail(detail.id),
        detail,
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.group.overview() });
      void invalidateMyActivity(queryClient);
    },
  });
}

/** 사용 중인 소모임 카테고리. 관리자가 바꿀 때만 달라져 자주 다시 받지 않는다. */
export function useGroupCategories() {
  return useQuery({
    queryKey: queryKeys.group.categories(),
    queryFn: fetchGroupCategories,
    staleTime: 30 * 60 * 1000,
  });
}

export function useGroupDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.group.detail(id),
    queryFn: () => fetchGroupDetail(id),
    enabled: Boolean(id),
  });
}

/** 멤버 명단. 상세가 이미 함께 받으므로 같은 캐시를 쓴다(따로 다시 받지 않는다). */
export function useGroupMembers(id: string) {
  return useQuery({
    queryKey: queryKeys.group.detail(id),
    queryFn: () => fetchGroupDetail(id),
    select: (detail) => detail.memberList,
  });
}

export function useCreateGroupNotice(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<GroupNoticeInput, "groupId">) =>
      createGroupNotice({ ...input, groupId }),
    onSuccess: (notice) => {
      queryClient.setQueryData<GroupDetail>(
        queryKeys.group.detail(groupId),
        (detail) =>
          detail ? { ...detail, notices: [notice, ...detail.notices] } : detail,
      );
    },
  });
}

export function useUpdateGroupNotice(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<GroupNoticeUpdateInput, "groupId">) =>
      updateGroupNotice({ ...input, groupId }),
    onSuccess: (updated) => {
      queryClient.setQueryData<GroupDetail>(
        queryKeys.group.detail(groupId),
        (detail) =>
          detail
            ? {
                ...detail,
                notices: detail.notices.map((notice) =>
                  notice.id === updated.id ? updated : notice,
                ),
              }
            : detail,
      );
    },
  });
}

function syncGroupMembership(
  queryClient: ReturnType<typeof useQueryClient>,
  detail: GroupDetail,
) {
  queryClient.setQueryData<GroupDetail>(
    queryKeys.group.detail(detail.id),
    detail,
  );
  queryClient.invalidateQueries({ queryKey: queryKeys.group.overview() });
  void invalidateMyActivity(queryClient);
}

export function useJoinGroup(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => joinGroup(groupId),
    onSuccess: (detail) => syncGroupMembership(queryClient, detail),
    // 실패는 대개 서버 상태가 화면과 달라서다(COM014·016·017). 상세를 다시 읽어 버튼을 맞춘다
    onError: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.group.detail(groupId),
      }),
  });
}

export function useLeaveGroup(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => leaveGroup(groupId),
    onSuccess: (detail) => syncGroupMembership(queryClient, detail),
    // 실패는 대개 서버 상태가 화면과 달라서다(COM014·016·017). 상세를 다시 읽어 버튼을 맞춘다
    onError: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.group.detail(groupId),
      }),
  });
}

export function useCancelGroupApplication(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => cancelGroupApplication(groupId),
    onSuccess: (detail) => syncGroupMembership(queryClient, detail),
    // 실패는 대개 서버 상태가 화면과 달라서다(COM014·016·017). 상세를 다시 읽어 버튼을 맞춘다
    onError: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.group.detail(groupId),
      }),
  });
}

export function useDeleteGroupNotice(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (noticeId: string) => deleteGroupNotice({ groupId, noticeId }),
    onSuccess: (_, noticeId) => {
      queryClient.setQueryData<GroupDetail>(
        queryKeys.group.detail(groupId),
        (detail) =>
          detail
            ? {
                ...detail,
                notices: detail.notices.filter(({ id }) => id !== noticeId),
              }
            : detail,
      );
    },
  });
}

export function useUpdateGroup(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<GroupUpdateInput, "groupId">) =>
      updateGroup({ ...input, groupId }),
    onSuccess: (detail) => {
      queryClient.setQueryData<GroupDetail>(
        queryKeys.group.detail(groupId),
        detail,
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.group.overview() });
      void invalidateMyActivity(queryClient);
    },
  });
}

export function useDeleteGroup(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteGroup(groupId),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: queryKeys.group.detail(groupId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.group.overview() });
      void invalidateMyActivity(queryClient);
    },
  });
}

export function useKickGroupMember(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (targetUserId: string) =>
      kickGroupMember({ groupId, targetUserId }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.group.detail(groupId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.group.overview() });
      void invalidateMyActivity(queryClient);
    },
  });
}

/** 소모임장이 가입 신청을 승인·반려한다. 상세(인원·대기 목록)와 멤버를 다시 받는다. */
export function useUpdateGroupMemberStatus(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<GroupMemberStatusInput, "groupId">) =>
      updateGroupMemberStatus({ ...input, groupId }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.group.detail(groupId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.group.overview() });
      void invalidateMyActivity(queryClient);
    },
  });
}

export function useTransferGroupLeader(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (newLeaderUserId: string) =>
      transferGroupLeader({ groupId, newLeaderUserId }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.group.detail(groupId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.group.overview() });
      void invalidateMyActivity(queryClient);
    },
  });
}

export function useUpdateGroupStatus(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: GroupRecruitStatus) =>
      updateGroupStatus({ groupId, status }),
    onSuccess: (detail) => {
      queryClient.setQueryData<GroupDetail>(
        queryKeys.group.detail(groupId),
        detail,
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.group.overview() });
      void invalidateMyActivity(queryClient);
    },
  });
}
