import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react-native";
import {
  useLocalSearchParams,
  useNavigation,
  usePathname,
  useRouter,
} from "expo-router";
import { Alert, StyleSheet } from "react-native";
import GroupDetailScreen from "../group/[id]";
import GroupMembersScreen from "../group/members";
import GroupScreen from "../group";
import VolunteerScreen from "../volunteer";
import GroupNoticesScreen from "../group/notices";
import { ApiError } from "../../../src/lib/apiClient";
import { renderWithClient } from "../../../src/test/renderWithClient";
import * as groupService from "../../../src/services/groupService";
import type { GroupDetail } from "../../../src/types/group";

// 창 닫힘 막기(usePreventRemove)는 네비게이터가 있어야 돌아서 화면 테스트에선 비워 둔다.
import { mockTabServices } from "../../../src/test/mockTabServices";

jest.mock("expo-router/react-navigation", () => ({
  usePreventRemove: jest.fn(),
}));

/** 기본 소모임 상세에서 멤버 명단만 바꾼다. */
async function mockGroupMemberList(memberList: GroupDetail["memberList"]) {
  const detail = await groupService.fetchGroupDetail("1");
  jest
    .spyOn(groupService, "fetchGroupDetail")
    .mockResolvedValue({ ...detail, memberList });
}

describe("group smoke screens", () => {
  beforeEach(mockTabServices);

  it("renders the group screen", async () => {
    const push = jest.fn();
    jest
      .mocked(useRouter)
      .mockReturnValue({ push, setParams: jest.fn() } as never);
    renderWithClient(<GroupScreen />);

    expect(screen.getByText("소모임")).toBeTruthy();
    expect(screen.getByText("함께 모여 삶을 나눠요")).toBeTruthy();
    expect(screen.getByText("내 소모임")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("소모임 개설"));
    expect(push).toHaveBeenCalledWith("/modal/group-new");
  });

  it("opens the volunteer form from the volunteer tab", async () => {
    const push = jest.fn();
    jest
      .mocked(useRouter)
      .mockReturnValue({ push, setParams: jest.fn() } as never);
    renderWithClient(<VolunteerScreen />);

    // 봉사는 카테고리를 고르지 않는다
    expect(screen.queryByTestId("group-category-PRAYER")).toBeNull();
    fireEvent.press(await screen.findByLabelText("봉사 개설"));
    expect(push).toHaveBeenCalledWith("/modal/volunteer-new");
  });

  it("shows schedule, location and remaining seats on each group card", async () => {
    const groupTab = renderWithClient(<GroupScreen />);
    await screen.findByTestId("group-card-1");

    // 일정·장소가 있으면 한 줄로, 없으면 줄을 그리지 않는다
    expect(screen.getByTestId("group-card-1-where")).toHaveTextContent(
      "매주 토요일 · 북한산",
    );
    expect(screen.queryByTestId("group-card-2-where")).toBeNull();
    const firstCard = screen.getByTestId("group-card-1");
    // 막대 글자는 화면에 보이고, 낭독은 카드 이름 하나로 한 번만 읽는다
    expect(
      within(firstCard).getByText("6 / 12명", { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(
      within(firstCard).getByText("6자리 남음", {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();
    expect(firstCard.props.accessibilityLabel).toBe(
      "토요 산악회, 모집중, 매주 토요일 · 북한산, 6 / 12명, 6자리 남음",
    );
    expect(
      within(screen.getByTestId("group-card-2")).getByText("2자리 남음", {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();

    groupTab.unmount();
    renderWithClient(<VolunteerScreen />);
    expect(
      await screen.findByTestId("group-service-card-service-1-where"),
    ).toHaveTextContent("주일 10:30 · 교회 식당");
    expect(
      screen.getByText("신청 17 / 23명", { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  it("renders the joined groups when mine segment is selected", async () => {
    renderWithClient(<GroupScreen />);
    await screen.findByText("내 소모임");

    fireEvent.press(screen.getByTestId("group-section-mine"));

    const list = within(screen.getByTestId("screen-group-scroll"));
    expect(await list.findByText("토요 산악회")).toBeTruthy();
    expect(list.getByText("독서 나눔")).toBeTruthy();
    expect(list.getByText("엄마들의 수다방")).toBeTruthy();
  });

  it("filters groups by category and toggles sticky controls on scroll", async () => {
    const setParams = jest.fn();
    jest
      .mocked(useRouter)
      .mockReturnValue({ push: jest.fn(), setParams } as never);
    renderWithClient(<GroupScreen />);
    await screen.findByTestId("group-card-1");

    fireEvent.press(screen.getByTestId("group-category-PRAYER"));
    await waitFor(() =>
      expect(setParams).toHaveBeenCalledWith({ category: "PRAYER" }),
    );

    // 내릴 때 숨김
    fireEvent.scroll(screen.getByTestId("screen-group-scroll"), {
      nativeEvent: {
        contentOffset: { x: 0, y: 13 },
        contentSize: { width: 390, height: 3000 },
        layoutMeasurement: { width: 390, height: 700 },
      },
    });
    expect(
      screen.getByTestId("screen-group-sticky-controls", {
        includeHiddenElements: true,
      }).props.pointerEvents,
    ).toBe("none");

    // 위로 살짝 올리면 세그먼트·필터 다시 표시
    fireEvent.scroll(screen.getByTestId("screen-group-scroll"), {
      nativeEvent: {
        contentOffset: { x: 0, y: 9 },
        contentSize: { width: 390, height: 3000 },
        layoutMeasurement: { width: 390, height: 700 },
      },
    });
    expect(
      screen.getByTestId("screen-group-sticky-controls").props.pointerEvents,
    ).toBe("auto");
  });

  it("asks the server for the category and pages through its results", async () => {
    const fetchPage = jest
      .spyOn(groupService, "fetchGroupFilteredPage")
      .mockImplementation(async ({ lastId }) => ({
        services: [],
        groups: [
          {
            id: lastId == null ? "20" : "10",
            name: "기도 모임",
            description: "",
            category: "PRAYER",
            schedule: "",
            location: "",
            currentMembers: 1,
            maxMembers: 10,
            status: "open" as const,
            isJoined: false,
          },
        ],
        hasNext: lastId == null,
        nextCursor: lastId == null ? 20 : null,
      }));
    renderWithClient(<GroupScreen />);
    await screen.findByTestId("group-card-1");
    expect(fetchPage).not.toHaveBeenCalled();

    fireEvent.press(screen.getByTestId("group-category-PRAYER"));

    expect(await screen.findByTestId("group-card-20")).toBeTruthy();
    expect(screen.queryByTestId("group-card-1")).toBeNull();
    // 서버가 거르므로 남은 쪽을 미리 다 받지 않고, 끝까지 내렸을 때만 받는다
    expect(fetchPage).toHaveBeenCalledTimes(1);
    expect(fetchPage).toHaveBeenLastCalledWith({
      kind: "group",
      category: "PRAYER",
      lastId: undefined,
      keyword: undefined,
    });

    fireEvent.scroll(screen.getByTestId("screen-group-scroll"), {
      nativeEvent: {
        contentOffset: { x: 0, y: 2300 },
        contentSize: { width: 390, height: 3000 },
        layoutMeasurement: { width: 390, height: 700 },
      },
    });
    expect(await screen.findByTestId("group-card-10")).toBeTruthy();
    expect(fetchPage).toHaveBeenLastCalledWith(
      expect.objectContaining({ category: "PRAYER", lastId: 20 }),
    );
  });

  it("shows an error instead of an empty list when the filtered list fails", async () => {
    const fetchPage = jest
      .spyOn(groupService, "fetchGroupFilteredPage")
      .mockRejectedValue(new Error("network"));
    renderWithClient(<GroupScreen />);
    fireEvent.press(await screen.findByTestId("group-category-PRAYER"));

    expect(await screen.findByText("다시 시도")).toBeTruthy();
    const calls = fetchPage.mock.calls.length;
    fireEvent.press(screen.getByText("다시 시도"));
    await waitFor(() =>
      expect(fetchPage.mock.calls.length).toBeGreaterThan(calls),
    );
  });

  it("searches groups by keyword and returns to the full list when closed", async () => {
    const fetchPage = jest.spyOn(groupService, "fetchGroupFilteredPage");
    renderWithClient(<GroupScreen />);
    await screen.findByTestId("group-card-1");

    fireEvent.press(screen.getByLabelText("소모임 검색"));
    // 검색하는 동안 세그먼트 자리에 검색칸이 놓인다
    expect(screen.queryByTestId("group-section-mine")).toBeNull();
    fireEvent.changeText(screen.getByTestId("group-search-input"), " 찬양 ");

    await waitFor(() =>
      expect(fetchPage).toHaveBeenLastCalledWith(
        expect.objectContaining({ kind: "group", keyword: "찬양" }),
      ),
    );
    expect(await screen.findByText("찬양 동아리")).toBeTruthy();
    await waitFor(() =>
      expect(screen.queryByText("화요 새벽기도회")).toBeNull(),
    );

    fireEvent.changeText(screen.getByTestId("group-search-input"), "없는말");
    expect(await screen.findByText("검색 결과가 없어요")).toBeTruthy();

    fireEvent.press(screen.getByLabelText("검색 닫기"));
    expect(await screen.findByText("화요 새벽기도회")).toBeTruthy();
    expect(screen.getByTestId("group-section-mine")).toBeTruthy();
  });

  it("받은 쪽이 비어도 다음 쪽이 있으면 이어 받아 보인다", async () => {
    const fetchPage = jest.spyOn(groupService, "fetchGroupFilteredPage");
    const real = await groupService.fetchGroupFilteredPage({ kind: "group" });
    fetchPage.mockImplementation(async ({ lastId }) =>
      lastId == null
        ? { ...real, groups: [], services: [], hasNext: true, nextCursor: 9 }
        : { ...real, hasNext: false },
    );
    renderWithClient(<GroupScreen />);

    fireEvent.press(screen.getByLabelText("소모임 검색"));
    fireEvent.changeText(screen.getByTestId("group-search-input"), "기도");

    await waitFor(() =>
      expect(fetchPage).toHaveBeenLastCalledWith(
        expect.objectContaining({ lastId: 9, keyword: "기도" }),
      ),
    );
    expect(await screen.findByText(real.groups[0].name)).toBeTruthy();
    expect(screen.queryByText("검색 결과가 없어요")).toBeNull();
  });

  it("목록을 내려 컨트롤이 숨은 상태에서도 검색을 열면 검색칸이 보인다", async () => {
    renderWithClient(<GroupScreen />);
    const controls = () =>
      screen.getByTestId("screen-group-sticky-controls", {
        includeHiddenElements: true,
      }).props.pointerEvents;

    fireEvent.scroll(screen.getByTestId("screen-group-scroll"), {
      nativeEvent: {
        contentOffset: { x: 0, y: 200 },
        contentSize: { width: 390, height: 3000 },
        layoutMeasurement: { width: 390, height: 800 },
      },
    });
    expect(controls()).toBe("none");
    fireEvent.press(screen.getByLabelText("소모임 검색"));
    expect(controls()).toBe("auto");
  });

  it("searches volunteers from the volunteer tab", async () => {
    const fetchPage = jest.spyOn(groupService, "fetchGroupFilteredPage");
    renderWithClient(<VolunteerScreen />);

    fireEvent.press(screen.getByLabelText("봉사 검색"));
    fireEvent.changeText(
      screen.getByTestId("volunteer-search-input"),
      "없는말",
    );

    expect(await screen.findByText("검색 결과가 없어요")).toBeTruthy();
    expect(fetchPage).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: "service", keyword: "없는말" }),
    );
  });

  it("opens search on the public list from 내 소모임", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ section: "mine" });
    renderWithClient(<GroupScreen />);

    fireEvent.press(screen.getByTestId("group-search-toggle"));
    expect(
      screen.getByPlaceholderText("소모임 이름이나 내용으로 찾기"),
    ).toBeTruthy();
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("resets the existing group list without remounting it for detail", async () => {
    const dispatch = jest.fn();
    let blurGroupList: (() => void) | undefined;
    let focusGroupList: (() => void) | undefined;
    let finishGroupTransition:
      | ((event: { data: { closing: boolean } }) => void)
      | undefined;
    const addListener = jest.fn((event: string, listener: never) => {
      if (event === "blur") blurGroupList = listener;
      if (event === "focus") focusGroupList = listener;
      if (event === "transitionEnd") finishGroupTransition = listener;
      return jest.fn();
    });
    jest.mocked(useNavigation).mockReturnValue({
      addListener,
      dispatch,
      isFocused: () => true,
      getState: () => ({ type: "stack" }),
      getParent: () => undefined,
    } as never);
    jest
      .mocked(useRouter)
      .mockReturnValue({ push: jest.fn(), setParams: jest.fn() } as never);
    try {
      renderWithClient(<GroupScreen />);
      await screen.findByTestId("group-card-1");

      const previousScroll = screen.getByTestId("screen-group-scroll");
      const previousSegmentIndicator = screen.getByTestId(
        "group-section-indicator",
      );
      const previousCategoryIndicator = screen.getByTestId(
        "group-category-indicator",
      );

      dispatch.mockImplementation(() => {
        expect(screen.getByTestId("screen-group-scroll")).toBe(previousScroll);
        expect(screen.getByTestId("group-section-indicator")).toBe(
          previousSegmentIndicator,
        );
        expect(screen.getByTestId("group-category-indicator")).toBe(
          previousCategoryIndicator,
        );
      });

      fireEvent.press(screen.getByTestId("group-card-1"));

      expect(dispatch).toHaveBeenCalledWith({
        type: "PUSH",
        payload: { name: "[id]", params: { id: "1" } },
      });
      expect(blurGroupList).toBeDefined();
      expect(focusGroupList).toBeDefined();
      expect(finishGroupTransition).toBeDefined();

      act(() => blurGroupList?.());
      act(() => finishGroupTransition?.({ data: { closing: true } }));
      expect(screen.getByTestId("screen-group-scroll")).toBe(previousScroll);
      expect(screen.getByTestId("group-section-indicator")).toBe(
        previousSegmentIndicator,
      );
      expect(screen.getByTestId("group-category-indicator")).toBe(
        previousCategoryIndicator,
      );

      act(() => focusGroupList?.());
      expect(screen.getByTestId("screen-group-scroll")).toBe(previousScroll);
    } finally {
      jest.mocked(useNavigation).mockReturnValue({
        addListener: () => () => undefined,
        dispatch: jest.fn(),
        isFocused: () => true,
        getState: () => ({ type: "stack" }),
        getParent: () => undefined,
      } as never);
    }
  });

  it("applies the group category filter to the groups list", async () => {
    const setParams = jest.fn();
    jest
      .mocked(useRouter)
      .mockReturnValue({ push: jest.fn(), setParams } as never);
    renderWithClient(<GroupScreen />);
    await screen.findByTestId("group-card-1");

    fireEvent.press(screen.getByTestId("group-category-PRAYER"));

    expect(await screen.findByText("화요 새벽기도회")).toBeTruthy();
    expect(screen.queryByText("찬양 동아리")).toBeNull();
    await waitFor(() =>
      expect(setParams).toHaveBeenCalledWith({ category: "PRAYER" }),
    );
  });

  it("falls back to all groups when the category param is not a server category", async () => {
    jest.spyOn(groupService, "fetchGroupCategories").mockResolvedValue([
      { code: "PRAYER", name: "기도모임" },
      { code: "HOBBY_CULTURE", name: "취미·문화" },
    ]);
    jest.mocked(useLocalSearchParams).mockReturnValue({ category: "bible" });
    renderWithClient(<GroupScreen />);

    // 예전 키(bible)는 서버 목록에 없으니 전체로 돌려 모든 모임을 보인다
    expect(await screen.findByText("화요 새벽기도회")).toBeTruthy();
    await waitFor(() => expect(screen.getByText("찬양 동아리")).toBeTruthy());
  });

  it("shows my volunteers with their approval state in 내 봉사", async () => {
    const overview = await groupService.fetchGroupOverviewPage();
    jest.spyOn(groupService, "fetchGroupOverviewPage").mockResolvedValue({
      ...overview,
      myServices: [
        {
          id: "31",
          name: "주차 안내 봉사",
          description: "",
          category: "OTHER",
          schedule: "",
          location: "",
          currentMembers: 3,
          maxMembers: 6,
          status: "pending",
        },
      ],
    });
    renderWithClient(<VolunteerScreen />);
    fireEvent.press(await screen.findByText("내 봉사"));

    // 개설자를 빼고 세고, 승인 전이면 배지로 알린다
    expect(
      (await screen.findByLabelText(/주차 안내 봉사/)).props,
    ).toMatchObject({
      accessibilityLabel: expect.stringMatching(/승인대기.*신청 2 \/ 5명/),
    });
  });

  it("moves inside the volunteer tab when opened from it", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    jest.mocked(usePathname).mockReturnValue("/volunteer/1");
    jest.spyOn(groupService, "fetchGroupDetail").mockResolvedValue({
      ...volunteerDetail,
      isLeader: true,
      pendingMembers: [
        {
          id: "u9",
          name: "김신청",
          role: "member",
          status: "pending",
        } as never,
      ],
    });
    try {
      renderWithClient(<GroupDetailScreen />);
      fireEvent.press(await screen.findByLabelText("신청 1명 확인하기"));
      expect(push).toHaveBeenCalledWith("/volunteer/members?id=1&tab=requests");
    } finally {
      jest.mocked(usePathname).mockReturnValue("/");
    }
  });

  it("opens the volunteer detail in the volunteer stack", async () => {
    const dispatch = jest.fn();
    const setParams = jest.fn();
    jest.mocked(useNavigation).mockReturnValue({
      addListener: () => () => undefined,
      dispatch,
      isFocused: () => true,
      getState: () => ({ type: "stack" }),
      getParent: () => undefined,
    } as never);
    jest.mocked(useRouter).mockReturnValue({ setParams } as never);
    const groupTab = renderWithClient(<GroupScreen />);
    await screen.findByTestId("group-card-1");
    const groupCardStyle = StyleSheet.flatten(
      screen.getByTestId("group-card-1").props.style,
    );

    groupTab.unmount();
    renderWithClient(<VolunteerScreen />);
    const serviceCard = await screen.findByTestId(
      "group-service-card-service-1",
    );
    expect(StyleSheet.flatten(serviceCard.props.style)).toEqual(groupCardStyle);
    expect(screen.getByText("주방 봉사팀")).toBeTruthy();
    expect(screen.getByText("주일 10:30 · 교회 식당")).toBeTruthy();
    const serviceCount = screen.getByTestId(
      "group-service-card-service-1-member-count",
      { includeHiddenElements: true },
    );
    expect(
      within(serviceCount).getByText("신청 17 / 23명", {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();
    fireEvent.press(serviceCard);
    expect(dispatch).toHaveBeenCalledWith({
      type: "PUSH",
      payload: { name: "[id]", params: { id: "5" } },
    });
  });

  it("renders the group detail screen", async () => {
    renderWithClient(<GroupDetailScreen />);

    expect(await screen.findByText("토요 산악회")).toBeTruthy();
    // 소모임에는 사진이 없어 대표 사진 자리 없이 상단 바 + 본문. 모집중은 진행 중(success) 배지.
    expect(screen.queryByTestId("group-detail-hero")).toBeNull();
    expect(screen.getByTestId("group-detail-sheet")).toBeTruthy();
    expect(screen.getByText("소모임")).toBeTruthy();
    expect(screen.getByText("모집중")).toBeTruthy();
    // 가입한 분에게는 최근 공지를 이름 바로 아래 강조 카드로 먼저 보인다.
    const recent = screen.getByTestId("group-recent-notice");
    expect(within(recent).getByText("5월 18일 토요일 모임 안내")).toBeTruthy();
    expect(within(recent).getByText("최근 공지 · 2일 전")).toBeTruthy();
    expect(screen.queryByText("신규 멤버 환영합니다")).toBeNull();
    // 소모임장·인원은 보기 카드 안 정보 줄.
    expect(
      within(screen.getByTestId("group-detail-info")).getByText("인원"),
    ).toBeTruthy();
    // 멤버는 4명까지 아바타, 나머지는 +N 더보기 · 전체보기.
    expect(screen.getByText("멤버 6")).toBeTruthy();
    expect(screen.getByText("+2")).toBeTruthy();
    expect(screen.getByLabelText("멤버 전체보기")).toBeTruthy();
    // 소모임장 버튼 5개 대신 '소모임 관리' 하나.
    expect(screen.queryByLabelText("수정")).toBeNull();
    expect(screen.getByTestId("group-manage-button")).toBeTruthy();
  });

  it("opens the recent notice list from the detail", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    renderWithClient(<GroupDetailScreen />);

    fireEvent.press(await screen.findByTestId("group-recent-notice"));
    expect(push).toHaveBeenCalledWith("/group/notices?id=1");
  });

  it("groups the leader actions into the manage sheet with delete last", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    renderWithClient(<GroupDetailScreen />);

    fireEvent.press(await screen.findByTestId("group-manage-button"));
    const sheet = await screen.findByTestId("group-manage-sheet");
    const labels = within(sheet)
      .getAllByRole("button")
      .map((button) => button.props.accessibilityLabel);
    expect(labels).toEqual([
      "소모임 수정",
      "공지 관리",
      "멤버 관리",
      "모집 마감하기",
      "소모임장 이관",
      "소모임 삭제",
    ]);

    fireEvent.press(screen.getByTestId("group-manage-sheet-notices"));
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/group/notices?id=1"),
    );

    fireEvent.press(screen.getByTestId("group-manage-button"));
    fireEvent.press(await screen.findByTestId("group-manage-sheet-delete"));
    expect(await screen.findByText("소모임을 삭제할까요?")).toBeTruthy();
  });

  it("confirms before closing recruitment and alerts when it fails", async () => {
    const update = jest
      .spyOn(groupService, "updateGroupStatus")
      .mockRejectedValue(new Error(""));
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    renderWithClient(<GroupDetailScreen />);

    fireEvent.press(await screen.findByTestId("group-manage-button"));
    fireEvent.press(await screen.findByText("모집 마감하기"));
    expect(await screen.findByText("모집을 마감할까요?")).toBeTruthy();
    expect(update).not.toHaveBeenCalled();
    fireEvent.press(screen.getByText("마감"));
    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith(
        "상태 변경 실패",
        "모집 상태를 바꾸지 못했어요. 다시 시도해주세요.",
      ),
    );
    alert.mockRestore();
  });

  const volunteerDetail = {
    id: "1",
    kind: "service" as const,
    name: "성탄 주방 봉사",
    description: "성탄 예배 후 식사 준비를 도와요",
    category: "OTHER",
    schedule: "2026.12.24 (목) 오후 2:00",
    location: "본당 주방",
    requiresApproval: false,
    memberList: [],
    pendingMembers: [],
    myApplicationStatus: null,
    currentMembers: 5,
    maxMembers: 10,
    status: "open" as const,
    leaderName: "박서준",
    isLeader: false,
    isJoined: false,
    members: ["박서준", "김다은", "이하늘"],
    notices: [],
  };

  it("shows a volunteer detail with only what a one-time sign-up needs", async () => {
    jest
      .spyOn(groupService, "fetchGroupDetail")
      .mockResolvedValue(volunteerDetail);
    renderWithClient(<GroupDetailScreen />);

    expect(await screen.findByText("성탄 주방 봉사")).toBeTruthy();
    expect(screen.getByText("담당자")).toBeTruthy();
    expect(screen.getByText("날짜·시간")).toBeTruthy();
    // 담당자를 빼고 센다: 서버 5 / 10명 → 신청 4 / 필요 9명
    expect(screen.getByTestId("volunteer-detail-seats")).toHaveTextContent(
      "신청 4 / 필요 9명 · 5자리 남음",
    );
    expect(screen.getByTestId("group-join-button")).toHaveTextContent(
      "봉사 신청하기",
    );
    // 일회성이라 다른 신청자 명단·공지는 보이지 않는다
    expect(screen.queryByTestId("group-members-section")).toBeNull();
    expect(screen.queryByTestId("volunteer-applicants-section")).toBeNull();
    expect(screen.queryByTestId("group-notice-empty")).toBeNull();
  });

  it("lets a volunteer applicant cancel instead of leaving a group", async () => {
    jest.spyOn(groupService, "fetchGroupDetail").mockResolvedValue({
      ...volunteerDetail,
      isJoined: true,
      myApplicationStatus: "approved",
    });
    renderWithClient(<GroupDetailScreen />);

    expect(await screen.findByTestId("volunteer-applied-hint")).toBeTruthy();
    fireEvent.press(screen.getByTestId("group-leave-button"));
    expect(await screen.findByText("봉사 신청을 취소할까요?")).toBeTruthy();
  });

  it("gives the volunteer host the applicant list and volunteer actions", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    jest.spyOn(groupService, "fetchGroupDetail").mockResolvedValue({
      ...volunteerDetail,
      isLeader: true,
      isJoined: true,
    });
    renderWithClient(<GroupDetailScreen />);

    expect(
      await screen.findByTestId("volunteer-applicants-section"),
    ).toHaveTextContent(/신청자 2/);
    expect(screen.getByText("김다은")).toBeTruthy();
    fireEvent.press(screen.getByTestId("group-manage-button"));
    const sheet = await screen.findByTestId("group-manage-sheet");
    expect(
      within(sheet)
        .getAllByRole("button")
        .map((button) => button.props.accessibilityLabel),
    ).toEqual(["봉사 수정", "신청자 관리", "모집 마감하기", "봉사 삭제"]);
    fireEvent.press(screen.getByTestId("group-manage-sheet-edit"));
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/modal/volunteer-new?id=1"),
    );
  });

  it("tells a non-member above the join button that the leader approves", async () => {
    jest.spyOn(groupService, "fetchGroupDetail").mockResolvedValue({
      id: "1",
      name: "토요 산악회",
      description: "함께 산을 오르며 교제해요",
      category: "HOBBY_CULTURE",
      schedule: "",
      location: "",
      requiresApproval: true,
      memberList: [],
      pendingMembers: [],
      myApplicationStatus: null,
      currentMembers: 6,
      maxMembers: 12,
      status: "open",
      leaderName: "김은혜",
      isLeader: false,
      isJoined: false,
      members: ["김은혜"],
      notices: [
        {
          id: "n",
          title: "멤버에게만 보일 공지",
          content: "내용",
          preview: "내용",
          createdAt: "2026-12-01T10:00:00",
          isEdited: false,
        },
      ],
    });
    renderWithClient(<GroupDetailScreen />);

    expect(await screen.findByTestId("group-approval-hint")).toHaveTextContent(
      "소모임장이 승인하면 참여돼요.",
    );
    // 가입 전에는 소개 → 정보 → 멤버만. 공지는 보이지 않는다.
    expect(screen.queryByTestId("group-recent-notice")).toBeNull();
    expect(screen.queryByText("멤버에게만 보일 공지")).toBeNull();
  });

  it("shows schedule and location and sends a join request for approval groups", async () => {
    const approvalGroup: GroupDetail = {
      id: "1",
      name: "토요 산악회",
      description: "함께 산을 오르며 교제해요",
      category: "HOBBY_CULTURE",
      schedule: "매주 토요일 오전 8시",
      location: "교회 1층 로비",
      requiresApproval: true,
      memberList: [],
      pendingMembers: [],
      myApplicationStatus: null,
      currentMembers: 6,
      maxMembers: 12,
      status: "open",
      leaderName: "김은혜",
      isLeader: false,
      isJoined: false,
      members: ["김은혜"],
      notices: [],
    };
    jest
      .spyOn(groupService, "fetchGroupDetail")
      .mockResolvedValue(approvalGroup);
    const join = jest
      .spyOn(groupService, "joinGroup")
      .mockResolvedValue({ ...approvalGroup, myApplicationStatus: "pending" });
    renderWithClient(<GroupDetailScreen />);

    expect(await screen.findByText("매주 토요일 오전 8시")).toBeTruthy();
    expect(screen.getByText("교회 1층 로비")).toBeTruthy();
    fireEvent.press(screen.getByText("가입 신청하기"));

    // 누르자마자 보내지 않고 확인 창을 먼저 띄운다. 취소하면 보내지 않는다.
    expect(screen.getByText("가입 신청할까요?")).toBeTruthy();
    fireEvent.press(screen.getByText("취소"));
    expect(join).not.toHaveBeenCalled();

    fireEvent.press(screen.getByText("가입 신청하기"));
    fireEvent.press(screen.getByText("신청"));

    await waitFor(() => expect(join).toHaveBeenCalledWith("1"));
    expect(await screen.findByText("가입 신청 취소")).toBeTruthy();
    expect(
      screen.getByText("가입 신청을 보냈어요. 소모임장이 승인하면 참여돼요."),
    ).toBeTruthy();
    // 성공은 시스템 알림이 아니라 토스트로 알린다
    expect(screen.getByText("가입 신청했어요")).toBeTruthy();
  });

  it("keeps a pending application after reopening and lets the applicant cancel it (#350)", async () => {
    const pendingGroup: GroupDetail = {
      id: "1",
      name: "토요 산악회",
      description: "함께 산을 오르며 교제해요",
      category: "HOBBY_CULTURE",
      schedule: "",
      location: "",
      requiresApproval: true,
      memberList: [],
      pendingMembers: [],
      myApplicationStatus: "pending",
      currentMembers: 6,
      maxMembers: 12,
      status: "open",
      leaderName: "김은혜",
      isLeader: false,
      isJoined: false,
      members: ["김은혜"],
      notices: [],
    };
    jest
      .spyOn(groupService, "fetchGroupDetail")
      .mockResolvedValue(pendingGroup);
    const cancel = jest
      .spyOn(groupService, "cancelGroupApplication")
      .mockResolvedValue({ ...pendingGroup, myApplicationStatus: null });
    renderWithClient(<GroupDetailScreen />);

    fireEvent.press(await screen.findByText("가입 신청 취소"));
    expect(screen.getByText("가입 신청을 취소할까요?")).toBeTruthy();
    fireEvent.press(screen.getByText("신청 취소"));

    await waitFor(() => expect(cancel).toHaveBeenCalledWith("1"));
    expect(await screen.findByText("가입 신청하기")).toBeTruthy();
  });

  it("shows the app message, not the server text, when cancelling fails", async () => {
    const pendingGroup: GroupDetail = {
      id: "1",
      name: "토요 산악회",
      description: "",
      category: "HOBBY_CULTURE",
      schedule: "",
      location: "",
      requiresApproval: true,
      memberList: [],
      pendingMembers: [],
      myApplicationStatus: "pending",
      currentMembers: 6,
      maxMembers: 12,
      status: "open",
      leaderName: "김은혜",
      isLeader: false,
      isJoined: false,
      members: ["김은혜"],
      notices: [],
    };
    jest
      .spyOn(groupService, "fetchGroupDetail")
      .mockResolvedValue(pendingGroup);
    jest.spyOn(groupService, "cancelGroupApplication").mockRejectedValue(
      new ApiError({
        code: "COM017",
        message: "server raw message",
        status: 400,
      }),
    );
    renderWithClient(<GroupDetailScreen />);

    fireEvent.press(await screen.findByText("가입 신청 취소"));
    fireEvent.press(screen.getByText("신청 취소"));

    expect(
      await screen.findByText(
        "이미 승인된 멤버예요. 소모임 나가기를 이용해 주세요.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText("server raw message")).toBeNull();
  });

  it("offers to apply again after a rejected application", async () => {
    jest.spyOn(groupService, "fetchGroupDetail").mockResolvedValue({
      id: "1",
      name: "토요 산악회",
      description: "",
      category: "HOBBY_CULTURE",
      schedule: "",
      location: "",
      requiresApproval: true,
      memberList: [],
      pendingMembers: [],
      myApplicationStatus: "rejected",
      currentMembers: 6,
      maxMembers: 12,
      status: "open",
      leaderName: "김은혜",
      isLeader: false,
      isJoined: false,
      members: ["김은혜"],
      notices: [],
    });
    renderWithClient(<GroupDetailScreen />);

    expect(await screen.findByText("다시 신청하기")).toBeTruthy();
    expect(
      screen.getByText("지난 가입 신청이 반려됐어요. 다시 신청할 수 있어요."),
    ).toBeTruthy();
  });

  it("lets the leader approve a pending join request from the members screen", async () => {
    await mockGroupMemberList([
      {
        userId: "leader",
        userName: "김은혜",
        joinedLabel: "2026.01",
        isLeader: true,
        isMine: true,
        status: "approved" as const,
      },
      {
        userId: "applicant",
        userName: "박한나",
        joinedLabel: "방금 전",
        isLeader: false,
        isMine: false,
        status: "pending" as const,
      },
    ]);
    const decide = jest
      .spyOn(groupService, "updateGroupMemberStatus")
      .mockResolvedValue(undefined);
    renderWithClient(<GroupMembersScreen />);

    // 소모임장은 '멤버 | 가입 신청' 탭. 대기 신청자는 멤버 수에 넣지 않는다
    expect(await screen.findByText("멤버 1")).toBeTruthy();
    fireEvent.press(screen.getByText("가입 신청 1"));
    expect(await screen.findByTestId("member-request-applicant")).toBeTruthy();
    expect(screen.getByText("방금 전 신청")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("박한나 가입 승인"));

    await waitFor(() =>
      expect(decide).toHaveBeenCalledWith({
        groupId: "1",
        targetUserId: "applicant",
        status: "approved",
      }),
    );
  });

  it("renders the group notice editor screen", () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ id: "1", mode: "write" });
    renderWithClient(<GroupNoticesScreen />);

    expect(screen.getByText("공지 작성")).toBeTruthy();
    // 옆으로 밀려 들어오는 화면이라 왼쪽 위는 ‹ 뒤로
    expect(screen.getByLabelText("뒤로")).toBeTruthy();
    expect(screen.queryByLabelText("닫기")).toBeNull();
    expect(
      screen.getByText(
        "등록하면 소모임 화면 맨 위에 보여요. 멤버만 볼 수 있어요.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByPlaceholderText("공지 제목을 입력해주세요"),
    ).toBeTruthy();
    expect(screen.queryByTestId("group-notice-delete")).toBeNull();
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("opens the notice screen as a list with a write button for the leader", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: "1" });
    renderWithClient(<GroupNoticesScreen />);

    expect(await screen.findByText("신규 멤버 환영합니다")).toBeTruthy();
    expect(screen.getByText("5월 18일 토요일 모임 안내")).toBeTruthy();
    fireEvent.press(screen.getByTestId("group-notice-write"));
    expect(push).toHaveBeenCalledWith("/group/notices?id=1&mode=write");
    fireEvent.press(screen.getByTestId("group-notice-card-notice-2"));
    expect(push).toHaveBeenCalledWith("/group/notices?id=1&noticeId=notice-2");
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("shows notices read-only to members without a write button", async () => {
    jest.spyOn(groupService, "fetchGroupDetail").mockResolvedValue({
      id: "1",
      name: "토요 산악회",
      description: "",
      category: "HOBBY_CULTURE",
      schedule: "",
      location: "",
      requiresApproval: false,
      memberList: [],
      pendingMembers: [],
      myApplicationStatus: "approved",
      currentMembers: 6,
      maxMembers: 12,
      status: "open",
      leaderName: "김은혜",
      isLeader: false,
      isJoined: true,
      members: ["김은혜"],
      notices: [
        {
          id: "n1",
          title: "교재 준비해 주세요",
          content: "이번 주는 3장까지 읽어 와요.",
          preview: "이번 주는 3장까지 읽어 와요.",
          createdAt: new Date(Date.now() - 24 * 60 * 60_000).toISOString(),
          isEdited: true,
        },
      ],
    });
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: "1" });
    renderWithClient(<GroupNoticesScreen />);

    expect(
      await screen.findByText("이번 주는 3장까지 읽어 와요."),
    ).toBeTruthy();
    expect(screen.getByText("1일 전 · 수정됨")).toBeTruthy();
    expect(screen.queryByTestId("group-notice-write")).toBeNull();
    // 멤버는 공지를 신고할 수 있다(앱 심사 1.2)
    fireEvent.press(screen.getByTestId("group-notice-report-n1"));
    expect(await screen.findByTestId("radio-sheet-confirm")).toBeTruthy();
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("creates a group notice and persists it in the detail", async () => {
    const back = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ back } as never);
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ id: "1", mode: "write" });
    const editor = renderWithClient(<GroupNoticesScreen />);

    fireEvent.changeText(
      screen.getByPlaceholderText("공지 제목을 입력해주세요"),
      "새 모임 공지",
    );
    fireEvent.changeText(
      screen.getByPlaceholderText(/공지 내용을 입력해주세요/),
      "이번 주 모임 장소가 변경되었습니다.",
    );
    fireEvent.press(screen.getByTestId("group-notice-submit"));

    // 저장하면 쓰기 전 화면(공지 목록·상세)으로 돌아간다
    await waitFor(() => expect(back).toHaveBeenCalled(), { timeout: 5000 });
    editor.unmount();
    jest.mocked(useLocalSearchParams).mockReturnValue({});
    renderWithClient(<GroupDetailScreen />);
    // 새 공지가 상세 맨 위 최근 공지가 된다
    const recent = await screen.findByTestId("group-recent-notice");
    expect(within(recent).getByText("새 모임 공지")).toBeTruthy();
  });

  it("updates and deletes a group notice from the editor", async () => {
    const back = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ back } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({
      id: "1",
      noticeId: "notice-1",
    });
    const editor = renderWithClient(<GroupNoticesScreen />);

    await waitFor(() =>
      expect(
        screen.getByPlaceholderText("공지 제목을 입력해주세요").props.value,
      ).toBe("5월 18일 토요일 모임 안내"),
    );
    fireEvent.changeText(
      screen.getByPlaceholderText("공지 제목을 입력해주세요"),
      "수정된 산악회 공지",
    );
    fireEvent.press(screen.getByTestId("group-notice-submit"));
    await waitFor(() => expect(back).toHaveBeenCalledTimes(1), {
      timeout: 5000,
    });
    editor.unmount();

    // 삭제는 오른쪽 위 작은 글자가 아니라 저장 버튼 아래 '공지 삭제'
    const deleteEditor = renderWithClient(<GroupNoticesScreen />);
    await screen.findByTestId("group-notice-delete");
    expect(screen.getByLabelText("공지 삭제")).toBeTruthy();
    fireEvent.press(screen.getByTestId("group-notice-delete"));
    fireEvent.press(screen.getAllByText("삭제").at(-1)!);
    await waitFor(() => expect(back).toHaveBeenCalledTimes(2), {
      timeout: 5000,
    });
    deleteEditor.unmount();

    jest.mocked(useLocalSearchParams).mockReturnValue({});
    renderWithClient(<GroupDetailScreen />);
    await screen.findByText("토요 산악회");
    expect(screen.queryByText("수정된 산악회 공지")).toBeNull();
  });

  it("renders the group members screen", async () => {
    renderWithClient(<GroupMembersScreen />);

    expect(screen.getByText("멤버 관리")).toBeTruthy();
    // 소모임장에게는 '멤버 | 가입 신청' 탭
    expect(await screen.findByText("멤버 8")).toBeTruthy();
    expect(screen.getByText("가입 신청 0")).toBeTruthy();
    expect(screen.getByText("소모임장")).toBeTruthy();
    expect(screen.getByText("나")).toBeTruthy();
    // 줄마다 붙던 작은 내보내기 버튼은 없고, 줄을 누르면 시트에서 고른다.
    expect(screen.queryByText("강퇴")).toBeNull();
    expect(screen.queryByText("내보내기")).toBeNull();
    expect(screen.queryByTestId("member-row-member-001")).toBeNull();
    fireEvent.press(screen.getByTestId("member-row-member-002"));
    fireEvent.press(await screen.findByTestId("group-member-sheet-kick"));
    expect(await screen.findByText("이요셉님을 내보낼까요?")).toBeTruthy();
    expect(
      screen.getByText("내보낸 멤버는 다시 신청해야 들어올 수 있어요."),
    ).toBeTruthy();
  });

  it("transfers the leader from the member sheet", async () => {
    const transferLeader = jest
      .spyOn(groupService, "transferGroupLeader")
      .mockResolvedValue(undefined);
    renderWithClient(<GroupMembersScreen />);

    fireEvent.press(await screen.findByTestId("member-row-member-003"));
    fireEvent.press(await screen.findByTestId("group-member-sheet-transfer"));
    expect(
      await screen.findByText("박한나님께 소모임장을 이관할까요?"),
    ).toBeTruthy();
    fireEvent.press(screen.getByText("이관"));
    await waitFor(() =>
      expect(transferLeader).toHaveBeenCalledWith({
        groupId: "1",
        newLeaderUserId: "member-003",
      }),
    );
  });

  it("opens the request tab first from the pending banner", async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ id: "1", tab: "requests" });
    renderWithClient(<GroupMembersScreen />);

    expect(await screen.findByTestId("group-pending-empty")).toHaveTextContent(
      "기다리는 가입 신청이 없어요",
    );
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("hides member removal for non-leaders opened from view all", async () => {
    await mockGroupMemberList([
      {
        userId: "member-001",
        userName: "김은혜",
        joinedLabel: "2026.01",
        isLeader: true,
        isMine: false,
        status: "approved" as const,
      },
      {
        userId: "member-002",
        userName: "이요셉",
        joinedLabel: "2026.02",
        isLeader: false,
        isMine: true,
        status: "approved" as const,
      },
    ]);
    renderWithClient(<GroupMembersScreen />);

    expect(await screen.findByText("전체 2명")).toBeTruthy();
    expect(screen.getByText("멤버")).toBeTruthy();
    // 일반 멤버에게는 탭도, 누를 줄도 없다
    expect(screen.queryByText("가입 신청 0")).toBeNull();
    expect(screen.queryByTestId("member-row-member-002")).toBeNull();
    expect(screen.queryByText("내보내기")).toBeNull();
  });

  it("renders the group leader transfer screen and selects a member", async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ id: "1", mode: "transfer" });
    renderWithClient(<GroupMembersScreen />);

    expect(screen.getByText("소모임장 이관")).toBeTruthy();
    expect(
      await screen.findByText(
        "이관하면 일반 멤버로 바뀌고 소모임장 권한이 바로 사라져요.",
      ),
    ).toBeTruthy();

    const transferButton = screen.getByTestId("group-transfer-submit");
    expect(transferButton).toBeTruthy();

    const transferLeader = jest
      .spyOn(groupService, "transferGroupLeader")
      .mockResolvedValue(undefined);
    const memberCandidate = await screen.findByTestId(
      "member-transfer-member-002",
    );
    fireEvent.press(memberCandidate);
    fireEvent.press(transferButton);

    expect(
      screen.getByText("이관하면 바로 일반 멤버로 바뀌고, 되돌릴 수 없어요."),
    ).toBeTruthy();
    fireEvent.press(screen.getByText("이관"));
    await waitFor(() =>
      expect(transferLeader).toHaveBeenCalledWith({
        groupId: "1",
        newLeaderUserId: "member-002",
      }),
    );

    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });
});
