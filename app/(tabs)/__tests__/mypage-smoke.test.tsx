import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react-native";
import { useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import MyPageScreen from "../../mypage";
import ActivityScreen from "../../mypage/activity";
import { groupStatusLabel } from "../../../src/services/groupMapper";
import EditProfileScreen from "../../mypage/edit";
import FaqScreen from "../../mypage/faq";
import PasswordChangeScreen from "../../mypage/password";
import MyPageTermsScreen from "../../mypage/terms";
import WithdrawScreen from "../../mypage/withdraw";
import { theme } from "../../../src/constants/theme";
import { renderWithClient } from "../../../src/test/renderWithClient";
import * as authService from "../../../src/services/authService";
import * as mypageService from "../../../src/services/mypageService";
import * as siteContentService from "../../../src/services/siteContentService";

// 창 닫힘 막기(usePreventRemove)는 네비게이터가 있어야 돌아서 화면 테스트에선 비워 둔다.
import { mockTabServices } from "../../../src/test/mockTabServices";

jest.mock("expo-router/react-navigation", () => ({
  usePreventRemove: jest.fn(),
}));

describe("mypage smoke screens", () => {
  beforeEach(mockTabServices);

  it("renders the my page screen", () => {
    const back = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ back } as never);
    renderWithClient(<MyPageScreen />);

    expect(screen.getByText("내 정보")).toBeTruthy();
    // 더보기에 있는 기도·삶공부는 여기에 다시 두지 않는다.
    expect(screen.queryByText("중보기도")).toBeNull();
    expect(screen.queryByText("삶공부")).toBeNull();
    expect(screen.getByText("활동 내역")).toBeTruthy();
    expect(screen.getByText("자주 묻는 질문")).toBeTruthy();
    expect(screen.getByText("비밀번호 변경")).toBeTruthy();
    expect(screen.getByText("약관 · 정책")).toBeTruthy();
    // 주제별로 묶고, 버전은 앱 설정값을 쓴다(글자로 적어 두지 않는다).
    expect(screen.getByText("내 활동")).toBeTruthy();
    expect(screen.getByText("계정")).toBeTruthy();
    expect(screen.getByText("도움말")).toBeTruthy();
    expect(screen.queryByText(/1\.0\.2/)).toBeNull();
    expect(screen.queryByText("회원탈퇴")).toBeNull();
    expect(screen.queryByText("차단 사용자")).toBeNull();
    // 글씨 크기는 메뉴가 아니라 맨 위 한 줄에서 바로 고른다.
    expect(screen.getByTestId("mypage-font-size")).toBeTruthy();
    expect(screen.getByTestId("mypage-font-size-large")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("뒤로"));
    expect(back).toHaveBeenCalledTimes(1);
  });

  it("shows confirmation dialog and clears the session on confirmed logout", async () => {
    const logout = jest
      .spyOn(authService, "logout")
      .mockRejectedValueOnce(new Error("keystore delete failed"));
    const replace = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ replace } as never);
    renderWithClient(<MyPageScreen />);

    fireEvent.press(screen.getByTestId("mypage-logout"));
    expect(screen.getByText("로그아웃할까요?")).toBeTruthy();

    const logoutButtons = screen.getAllByText("로그아웃");
    fireEvent.press(logoutButtons[logoutButtons.length - 1]);

    await waitFor(() => {
      expect(logout).toHaveBeenCalledTimes(1);
      expect(replace).toHaveBeenCalledWith("/login");
    });
  });

  it("closes the logout dialog when cancelled", () => {
    renderWithClient(<MyPageScreen />);

    fireEvent.press(screen.getByTestId("mypage-logout"));
    expect(screen.getByText("로그아웃할까요?")).toBeTruthy();

    fireEvent.press(screen.getByText("취소"));
    expect(screen.queryByText("로그아웃할까요?")).toBeNull();
  });

  it("renders the profile edit screen", () => {
    renderWithClient(<EditProfileScreen />);

    expect(screen.getByText("프로필 수정")).toBeTruthy();
    // 상단은 다른 마이페이지 화면처럼 '뒤로'다.
    expect(screen.getByLabelText("뒤로")).toBeTruthy();
    // 이름은 입력칸이 아니라 '바꿀 수 없는 정보' 카드의 글자다. 소속 교회는 바꿀 일이 없어 두지 않는다.
    expect(screen.getByText("바꿀 수 없는 정보")).toBeTruthy();
    expect(screen.queryByText("소속 교회")).toBeNull();
    expect(
      screen.getByText("이름을 바꾸려면 교회 사무실에 말씀해주세요."),
    ).toBeTruthy();
    expect(screen.queryByPlaceholderText("현재 비밀번호")).toBeNull();
    expect(screen.getByText("회원 탈퇴")).toBeTruthy();
  });

  it("opens withdraw from the small link on profile edit", () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    renderWithClient(<EditProfileScreen />);

    fireEvent.press(screen.getByTestId("profile-edit-withdraw"));
    expect(push).toHaveBeenCalledWith("/mypage/withdraw");
  });

  it("renders the password change screen with the strength bar", () => {
    renderWithClient(<PasswordChangeScreen />);

    expect(screen.getByText("비밀번호 변경")).toBeTruthy();
    expect(screen.getByPlaceholderText("현재 비밀번호")).toBeTruthy();
    expect(screen.queryByTestId("password-strength")).toBeNull();
    fireEvent.changeText(
      screen.getByPlaceholderText("새 비밀번호"),
      "abc12345",
    );
    expect(screen.getByTestId("password-strength")).toBeTruthy();
  });

  it("renders the activity screen", async () => {
    renderWithClient(<ActivityScreen />);

    expect(screen.getByText("활동 내역")).toBeTruthy();
    expect(screen.getByText("나눔 글")).toBeTruthy();
    expect(await screen.findByText("유아용 카시트 나눔해요")).toBeTruthy();
    // 개수는 탭 이름과 떨어진 작은 숫자 배지다.
    expect(screen.getByTestId("activity-tabs-posts-count")).toHaveTextContent(
      "1",
    );
    expect(
      screen.getByTestId("activity-tabs-comments-count"),
    ).toHaveTextContent("0");
  });

  it("shows activity comments in one grouped card, with my comment first and the original post below", async () => {
    jest.spyOn(mypageService, "fetchMyPageActivityComments").mockResolvedValue({
      items: [
        {
          id: "c-1",
          shareId: "post-1",
          content: "혹시 아직 나눔 가능할까요?",
          src: "유아용 카시트 나눔해요",
          date: "2시간 전",
        },
      ],
      currentPage: 1,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      hasNext: false,
      nextPage: null,
    });
    renderWithClient(<ActivityScreen />);
    fireEvent.press(await screen.findByText("댓글"));

    // 나눔 글 탭과 같은 흰 묶음 카드에 담는다
    expect(
      StyleSheet.flatten(
        (await screen.findByTestId("activity-comment-list")).props.style,
      ),
    ).toMatchObject({
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
    });
    const row = await screen.findByTestId("activity-comment-c-1");
    const source = within(row).getByTestId("activity-comment-c-1-source");
    // 내 댓글이 먼저, 원글 제목은 아래 작은 회색 한 줄
    expect(source).toHaveTextContent("유아용 카시트 나눔해요");
    expect(StyleSheet.flatten(source.props.style)).toMatchObject({
      fontSize: theme.typography.caption.fontSize,
      color: theme.colors.textMuted,
    });
    expect(source.props.numberOfLines).toBe(1);
    expect(
      StyleSheet.flatten(
        within(row).getByText("혹시 아직 나눔 가능할까요?").props.style,
      ),
    ).toMatchObject({ fontSize: theme.typography.body.fontSize });
    expect(within(row).getByText("글에 남김")).toBeTruthy();
    expect(within(row).getByText("2시간 전")).toBeTruthy();
    // 한 개뿐이면 끝 문구를 붙이지 않는다
    expect(screen.queryByText("마지막 활동이에요")).toBeNull();
  });

  it("opens the original post and group from activity rows", async () => {
    const push = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ push } as never);
    renderWithClient(<ActivityScreen />);

    fireEvent.press(await screen.findByTestId("activity-post-post-1"));
    expect(push).toHaveBeenCalledWith("/mypage/market/post-1");

    fireEvent.press(screen.getByText("소모임·봉사"));
    // 이미 참여한 모임이라 참여 인원·가입일만 보이고 모집 정보는 없다
    const groupCard = await screen.findByTestId("activity-group-group-1");
    expect(
      within(groupCard).getByText("6명 참여 · 2026.10.21 가입"),
    ).toBeTruthy();
    expect(within(groupCard).queryByText("모집중")).toBeNull();
    fireEvent.press(groupCard);
    expect(push).toHaveBeenCalledWith("/mypage/group/group-1");
  });

  it("marks only groups waiting for approval or rejected", async () => {
    const group = (id: string, status: "closed" | "pending" | "rejected") => ({
      id,
      name: `모임 ${id}`,
      members: 1,
      status,
      categoryCode: null,
      isVolunteer: true,
      joined: "2026.12.03",
      seed: 0,
    });
    jest.spyOn(mypageService, "fetchMyPageActivityGroups").mockResolvedValue({
      items: [
        group("a", "closed"),
        group("b", "pending"),
        group("c", "rejected"),
      ],
      currentPage: 1,
      size: 20,
      totalElements: 3,
      totalPages: 1,
      hasNext: false,
      nextPage: null,
    });
    renderWithClient(<ActivityScreen />);
    fireEvent.press(await screen.findByText("소모임·봉사"));

    const closed = await screen.findByTestId("activity-group-a");
    expect(within(closed).queryByText(groupStatusLabel("closed"))).toBeNull();
    for (const [id, status] of [
      ["b", "pending"],
      ["c", "rejected"],
    ] as const) {
      expect(
        within(screen.getByTestId(`activity-group-${id}`)).getByText(
          groupStatusLabel(status),
        ),
      ).toBeTruthy();
    }
    expect(screen.getByText("마지막 활동이에요")).toBeTruthy();
  });

  it("shows an error with retry instead of an empty list when activity fails", async () => {
    jest
      .spyOn(mypageService, "fetchMyPageActivityPosts")
      .mockRejectedValueOnce(new Error("INVALID_RESPONSE"));
    renderWithClient(<ActivityScreen />);

    expect(
      await screen.findByText(
        "활동 내역을 불러오지 못했어요. 다시 시도해주세요.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText("작성한 나눔 글이 없어요")).toBeNull();

    fireEvent.press(screen.getByText("다시 시도"));
    expect(await screen.findByText("유아용 카시트 나눔해요")).toBeTruthy();
  });

  it("loads more activity on scroll, but leaves a failed page to the retry button", async () => {
    const post = (id: string) => ({
      id,
      thumb: 0,
      thumbnailUri: null,
      title: `글 ${id}`,
      state: "open" as const,
      categoryCode: null,
      date: "2026.10.22",
    });
    const page = { size: 20, totalElements: 2, totalPages: 2 };
    const fetchPosts = jest
      .spyOn(mypageService, "fetchMyPageActivityPosts")
      .mockResolvedValueOnce({
        ...page,
        items: [post("a")],
        currentPage: 1,
        hasNext: true,
        nextPage: 1,
      })
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({
        ...page,
        items: [post("b")],
        currentPage: 2,
        hasNext: false,
        nextPage: null,
      });
    renderWithClient(<ActivityScreen />);
    await screen.findByText("글 a");
    const scrollToEnd = () =>
      fireEvent.scroll(screen.getByTestId("activity-scroll"), {
        nativeEvent: {
          layoutMeasurement: { height: 800 },
          contentOffset: { y: 100 },
          contentSize: { height: 900 },
        },
      });

    scrollToEnd();
    const retry = await screen.findByText("다시 시도");
    expect(screen.getByText("글 a")).toBeTruthy();
    scrollToEnd();
    expect(fetchPosts).toHaveBeenCalledTimes(2);

    fireEvent.press(retry);
    expect(await screen.findByText("글 b")).toBeTruthy();
  });

  it("keeps loading more activity after a failed refresh", async () => {
    const page = (id: string, nextPage: number | null) => ({
      items: [
        {
          id,
          thumb: 0,
          thumbnailUri: null,
          title: `글 ${id}`,
          state: "open" as const,
          categoryCode: null,
          date: "2026.10.22",
        },
      ],
      size: 20,
      totalElements: 2,
      totalPages: 2,
      currentPage: nextPage ?? 2,
      hasNext: nextPage !== null,
      nextPage,
    });
    const fetchPosts = jest
      .spyOn(mypageService, "fetchMyPageActivityPosts")
      .mockResolvedValueOnce(page("a", 1))
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(page("b", null));
    renderWithClient(<ActivityScreen />);
    await screen.findByText("글 a");
    const list = screen.getByTestId("activity-scroll");

    await act(async () => {
      list.props.refreshControl.props.onRefresh();
    });
    await waitFor(() => expect(fetchPosts).toHaveBeenCalledTimes(2));
    fireEvent.scroll(list, {
      nativeEvent: {
        layoutMeasurement: { height: 800 },
        contentOffset: { y: 100 },
        contentSize: { height: 900 },
      },
    });
    expect(await screen.findByText("글 b")).toBeTruthy();
  });

  it("adds hyphens to the phone number while typing on profile edit", () => {
    renderWithClient(<EditProfileScreen />);

    fireEvent.changeText(
      screen.getByPlaceholderText("010-XXXX-XXXX"),
      "01012345678",
    );
    expect(screen.getByDisplayValue("010-1234-5678")).toBeTruthy();
  });

  it("renders the FAQ screen", async () => {
    jest.spyOn(siteContentService, "getFaqs").mockResolvedValueOnce([
      {
        id: 1,
        name: "계정",
        faqs: [
          {
            id: 1,
            question: "회원가입은 어떻게 하나요?",
            answer:
              "로그인 화면에서 회원가입을 선택한 뒤 약관 동의와 기본 정보를 입력하면 가입할 수 있습니다.",
          },
        ],
      },
    ]);

    renderWithClient(<FaqScreen />);

    expect(screen.getByText("자주 묻는 질문")).toBeTruthy();
    expect(await screen.findByText("회원가입은 어떻게 하나요?")).toBeTruthy();
    expect(screen.getByText("전체")).toBeTruthy();
    expect(screen.getByText("계정")).toBeTruthy();
  });

  it("shows an error instead of an empty FAQ list when the FAQ fetch fails", async () => {
    jest
      .spyOn(siteContentService, "getFaqs")
      .mockRejectedValue(new Error("INVALID_RESPONSE"));
    renderWithClient(<FaqScreen />);

    expect(
      await screen.findByText(
        "자주 묻는 질문을 불러오지 못했어요. 다시 시도해주세요.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText("아직 올라온 질문이 없어요")).toBeNull();
  });

  it("renders the withdraw screen", () => {
    renderWithClient(<WithdrawScreen />);

    expect(screen.getByText("회원 탈퇴")).toBeTruthy();
    expect(screen.getByText("탈퇴하면 이렇게 돼요")).toBeTruthy();
    expect(screen.getByText("탈퇴하기")).toBeTruthy();
    fireEvent.press(screen.getByTestId("mypage-withdraw"));
    expect(screen.queryByText("정말 탈퇴할까요?")).toBeNull();
    fireEvent.press(screen.getByTestId("withdraw-agree"));
    fireEvent.press(screen.getByTestId("mypage-withdraw"));
    expect(screen.getByText("정말 탈퇴할까요?")).toBeTruthy();
  });

  it("renders the legal document screen", async () => {
    jest
      .spyOn(siteContentService, "getActiveSitePolicy")
      .mockResolvedValueOnce({
        id: 1,
        policyType: 1,
        title: "서비스 이용약관",
        content: "제1조 (목적)\n약관 내용입니다.",
        enforcedAt: "2026-01-01",
      });

    renderWithClient(<MyPageTermsScreen />);

    expect(screen.getByText("약관 · 정책")).toBeTruthy();
    expect(screen.getByText("개인정보 처리방침")).toBeTruthy();
    expect(await screen.findByText("서비스 이용약관")).toBeTruthy();
    expect(screen.getByText("2026.01.01 시행")).toBeTruthy();
    // 조 제목은 본문과 떨어진 소제목이다.
    expect(screen.getByTestId("legal-article-heading")).toHaveTextContent(
      "제1조 (목적)",
    );
    expect(screen.getByText("약관 내용입니다.")).toBeTruthy();
  });

  it("shows an error instead of an empty document when the policy fetch fails", async () => {
    jest
      .spyOn(siteContentService, "getActiveSitePolicy")
      .mockRejectedValue(new Error("INVALID_RESPONSE"));
    renderWithClient(<MyPageTermsScreen />);

    expect(
      await screen.findByText("약관을 불러오지 못했어요. 다시 시도해주세요."),
    ).toBeTruthy();
    expect(screen.queryByText("등록된 약관이 없어요")).toBeNull();
  });
});
