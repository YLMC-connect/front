import {
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Alert, StyleSheet } from "react-native";
import MarketScreen from "../market";
import MarketDetailScreen from "../market/[id]";
import { theme } from "../../../src/constants/theme";
import { renderWithClient } from "../../../src/test/renderWithClient";
import * as marketService from "../../../src/services/marketService";
import { reportService } from "../../../src/services/reportService";

// 창 닫힘 막기(usePreventRemove)는 네비게이터가 있어야 돌아서 화면 테스트에선 비워 둔다.
import { mockTabServices } from "../../../src/test/mockTabServices";

jest.mock("expo-router/react-navigation", () => ({
  usePreventRemove: jest.fn(),
}));

describe("market smoke screens", () => {
  beforeEach(mockTabServices);

  it("renders the market screen", async () => {
    const push = jest.fn();
    jest
      .mocked(useRouter)
      .mockReturnValue({ push, setParams: jest.fn() } as never);
    renderWithClient(<MarketScreen />);

    expect(screen.getByText("나눔")).toBeTruthy();
    expect(screen.getByTestId("screen-market-sticky-controls")).toBeTruthy();
    // 부제는 빼고 목록을 위로 올린다
    expect(
      screen.queryByText("이웃과 물건을 나누며 따뜻함을 전해요"),
    ).toBeNull();
    expect(screen.getByTestId("market-status-all")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("나눔 등록"));
    expect(push).toHaveBeenCalledWith("/modal/market-new");
    // 세그먼트는 '전체 / 내 나눔' 두 개이고 '전체'가 기본이다
    expect(screen.queryByTestId("market-status-sharing")).toBeNull();
    expect(screen.getByTestId("market-status-mine")).toBeTruthy();
    expect(
      screen.getByTestId("market-status-all").props.accessibilityState,
    ).toEqual({ selected: true });
    expect(screen.queryByTestId("market-status-reserved")).toBeNull();
    expect(screen.queryByTestId("market-status-done")).toBeNull();
    expect(
      await screen.findByText(
        "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
      ),
    ).toBeTruthy();
    expect(screen.getByText("토스터기·전기주전자 세트 나눔해요")).toBeTruthy();
  });

  it("moves done posts to the '끝난 나눔' group at the end of 전체", async () => {
    jest.spyOn(marketService, "fetchMarketOverviewPage").mockResolvedValue({
      items: [
        {
          id: "10",
          thumbSeed: 0,
          title: "끝난 책 묶음",
          authorName: "이민구",
          createdAt: "2026-12-01T10:00:00",
          status: "done",
          category: "BOOK_STATIONERY",
          isMine: false,
        },
        {
          id: "11",
          thumbSeed: 1,
          title: "예약된 유모차",
          authorName: "박기쁜",
          createdAt: "2026-12-01T10:00:00",
          status: "reserved",
          category: "BABY_KIDS",
          isMine: false,
        },
        {
          id: "12",
          thumbSeed: 2,
          title: "나눔중인 의자",
          authorName: "장인욱",
          createdAt: "2026-12-01T10:00:00",
          status: "sharing",
          category: "APPLIANCE_FURNITURE",
          isMine: false,
        },
      ],
      nextCursor: null,
      hasNext: false,
    } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({ status: "all" });
    renderWithClient(<MarketScreen />);

    await screen.findByTestId("market-row-active-11");
    // 진행 중 묶음 → '끝난 나눔' 제목 → 끝난 묶음 순서로 줄을 그린다.
    const rowIds = screen
      .getAllByTestId(/^market-row-|^market-done-heading$/)
      .map((node) => node.props.testID);
    expect(rowIds).toEqual([
      "market-row-active-11",
      "market-row-active-12",
      "market-done-heading",
      "market-row-done-10",
    ]);
    expect(
      within(screen.getByTestId("market-row-done-10")).getByText(
        "끝난 책 묶음",
      ),
    ).toBeTruthy();
    expect(screen.getByTestId("market-done-heading")).toHaveTextContent(
      "끝난 나눔",
    );
    // 상태는 사진 위 배지로 보인다
    expect(screen.getByTestId("market-post-10-done")).toBeTruthy();
    expect(screen.getByTestId("market-post-11-reserved")).toBeTruthy();

    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("filters and searches market posts", async () => {
    const setParams = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ setParams } as never);
    renderWithClient(<MarketScreen />);
    await screen.findByText(
      "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
    );

    // 카드 맨 위 카테고리 줄에도 같은 이름이 있어 필터 칩은 testID 로 고른다.
    fireEvent.press(screen.getByTestId("market-category-BOOK_STATIONERY"));
    await waitFor(() =>
      expect(setParams).toHaveBeenCalledWith({ category: "BOOK_STATIONERY" }),
    );
    expect(screen.getByText("어린이 동화책 30권 묶음 나눔")).toBeTruthy();
    expect(
      screen.queryByText("아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)"),
    ).toBeNull();

    // 내릴 때 숨김
    fireEvent.scroll(screen.getByTestId("screen-market-scroll"), {
      nativeEvent: {
        contentOffset: { y: 13 },
        // 목록(FlatList)은 화면·내용 크기도 함께 받는다.
        layoutMeasurement: { width: 390, height: 800 },
        contentSize: { width: 390, height: 2000 },
      },
    });
    expect(
      screen.getByTestId("screen-market-sticky-controls", {
        includeHiddenElements: true,
      }).props.pointerEvents,
    ).toBe("none");

    // 위로 살짝 올리면 세그먼트·필터 다시 표시
    fireEvent.scroll(screen.getByTestId("screen-market-scroll"), {
      nativeEvent: {
        contentOffset: { y: 9 },
        // 목록(FlatList)은 화면·내용 크기도 함께 받는다.
        layoutMeasurement: { width: 390, height: 800 },
        contentSize: { width: 390, height: 2000 },
      },
    });
    expect(
      screen.getByTestId("screen-market-sticky-controls").props.pointerEvents,
    ).toBe("auto");
  });

  it("restores a market category from the list route", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({
      category: "BOOK_STATIONERY",
    });
    renderWithClient(<MarketScreen />);

    expect(
      await screen.findByText("어린이 동화책 30권 묶음 나눔"),
    ).toBeTruthy();
    expect(
      screen.getByTestId("market-category-BOOK_STATIONERY").props
        .accessibilityState,
    ).toEqual({ selected: true });
    expect(
      screen.queryByText("아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)"),
    ).toBeNull();

    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("falls back to all when the route category is not in the server list", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ category: "GONE" });
    const fetchPage = jest.spyOn(marketService, "fetchMarketOverviewPage");
    renderWithClient(<MarketScreen />);

    await waitFor(() =>
      expect(
        screen.getByTestId("market-category-all").props.accessibilityState,
      ).toEqual({ selected: true }),
    );
    expect(fetchPage).toHaveBeenLastCalledWith({
      lastId: undefined,
      category: undefined,
    });

    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("목록을 내려 컨트롤이 숨은 상태에서도 검색을 열면 검색칸이 보인다", async () => {
    renderWithClient(<MarketScreen />);
    const controls = () =>
      screen.getByTestId("screen-market-sticky-controls", {
        includeHiddenElements: true,
      }).props.pointerEvents;

    fireEvent.scroll(screen.getByTestId("screen-market-scroll"), {
      nativeEvent: {
        contentOffset: { x: 0, y: 200 },
        contentSize: { width: 390, height: 3000 },
        layoutMeasurement: { width: 390, height: 800 },
      },
    });
    expect(controls()).toBe("none");
    fireEvent.press(screen.getByLabelText("나눔 검색"));
    expect(controls()).toBe("auto");
  });

  it("searches all posts by keyword from 내 나눔 and restores the list when closed", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ status: "mine" });
    const fetchPage = jest.spyOn(marketService, "fetchMarketOverviewPage");
    renderWithClient(<MarketScreen />);

    fireEvent.press(screen.getByLabelText("나눔 검색"));
    expect(screen.queryByTestId("market-status-mine")).toBeNull();
    fetchPage.mockResolvedValue({ items: [], hasNext: false });
    fireEvent.changeText(screen.getByTestId("market-search-input"), " 책상 ");

    expect(await screen.findByText("검색 결과가 없어요")).toBeTruthy();
    expect(fetchPage).toHaveBeenLastCalledWith({
      lastId: undefined,
      category: undefined,
      keyword: "책상",
    });

    fireEvent.press(screen.getByLabelText("검색 닫기"));
    expect(screen.getByTestId("market-status-mine")).toBeTruthy();
    expect(screen.queryByText("검색 결과가 없어요")).toBeNull();
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("shows only owned posts in the my market segment", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ status: "mine" });
    renderWithClient(<MarketScreen />);

    expect(
      await screen.findByText(
        "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
      ),
    ).toBeTruthy();
    expect(
      screen.getByTestId("market-status-mine").props.accessibilityState,
    ).toEqual({ selected: true });
    expect(screen.queryByText("유아용 카시트 (사용감 있음)")).toBeNull();

    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("updates filter params while keeping detail navigation on the back stack", async () => {
    const navigation = {
      back: jest.fn(),
      push: jest.fn(),
      setParams: jest.fn(),
    };
    jest.mocked(useRouter).mockReturnValue(navigation as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({});
    const list = renderWithClient(<MarketScreen />);

    await screen.findByText(
      "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
    );
    fireEvent.press(screen.getByTestId("market-status-mine"));
    await waitFor(() =>
      expect(navigation.setParams).toHaveBeenCalledWith({ status: "mine" }),
    );

    fireEvent.press(
      screen.getByText("아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)"),
    );
    expect(navigation.push).toHaveBeenCalledWith("/market/1");

    list.unmount();
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: "1" });
    renderWithClient(<MarketDetailScreen />);
    // 불러오는 화면에도 ‹ 가 있다. 상세가 다 뜬 뒤에 눌러야 바뀌는 순간에 눌러 놓치지 않는다
    await screen.findByTestId("market-meta");
    fireEvent.press(screen.getByLabelText("뒤로"));
    expect(navigation.back).toHaveBeenCalledTimes(1);

    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("renders the market detail screen", async () => {
    renderWithClient(<MarketDetailScreen />);

    expect(
      await screen.findByText(
        "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
      ),
    ).toBeTruthy();
    // 지운 댓글은 빼고 답글까지 센다
    expect(screen.getByText("댓글 4")).toBeTruthy();
    expect(
      screen.getByPlaceholderText("받은 댓글에 '답글 달기'로 대화해요"),
    ).toBeTruthy();
    // 당근형: 글쓴이 한 줄(아래 선) → 제목 → 회색 정보 한 줄. 상태 배지 줄은 없다
    expect(
      StyleSheet.flatten(screen.getByTestId("market-author-row").props.style),
    ).toMatchObject({
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    });
    expect(screen.getByTestId("market-meta")).toHaveTextContent(
      /상태 좋음 · 10분 전$/,
    );
    expect(screen.queryByText("나눔중")).toBeNull();
  });

  it("centers the market detail error state in the available screen", async () => {
    const back = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ back } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: "missing" });
    renderWithClient(<MarketDetailScreen />);

    expect(
      await screen.findByText(
        "나눔 글을 불러오지 못했어요. 다시 시도해주세요.",
      ),
    ).toBeTruthy();
    // 오류 화면도 다른 상세처럼 유리 상단바(뒤로)를 그린다
    expect(screen.getByTestId("market-detail-top-bar")).toBeTruthy();
    expect(screen.getByText("나눔")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("뒤로"));
    expect(back).toHaveBeenCalledTimes(1);
    expect(screen.getByText("불러오지 못했어요")).toBeTruthy();
    expect(screen.getByText("다시 시도")).toBeTruthy();
    expect(
      StyleSheet.flatten(
        screen.getByTestId("market-detail-error-center").props.style,
      ),
    ).toMatchObject({
      flex: 1,
      justifyContent: "center",
    });

    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("follows the design-system photo header on the market detail hero", async () => {
    renderWithClient(<MarketDetailScreen />);
    await screen.findByText(
      "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
    );

    const scrim = screen.getByTestId("market-hero-scrim");
    // 사진 위 헤더: 60% → 40% → 0%, 높이 safe-top + 상단바 + 24
    expect(scrim.props.colors).toEqual([
      "rgba(25,31,40,0.6)",
      "rgba(25,31,40,0.4)",
      "rgba(25,31,40,0)",
    ]);
    expect(scrim.props.locations).toEqual([0, 0.5, 1]);
    // 테스트 환경의 safe-top 은 24 라서 24 + 상단바(44) + 24
    expect(StyleSheet.flatten(scrim.props.style)).toMatchObject({
      height: 24 + theme.size.topbarHeight + theme.spacing[6],
    });
    const backStyle = StyleSheet.flatten(
      screen.getByLabelText("뒤로").props.style,
    );
    // 공통 상단바 뒤로 버튼과 같은 크기(아이콘 24 · label 글자 · 높이 44)
    expect(backStyle).toMatchObject({
      minWidth: 68,
      minHeight: theme.layout.touchTarget,
    });
    expect(
      StyleSheet.flatten(screen.getByText("뒤로").props.style),
    ).toMatchObject({
      fontSize: theme.typography.label.fontSize,
    });
    expect(backStyle.borderWidth).toBeUndefined();
    // 밝은 사진에서도 흰 글자가 보이게 사진 위에서는 반투명 어두운 알약을 깐다
    const pill = screen.getAllByTestId("market-header-chip-pill")[0];
    expect(StyleSheet.flatten(pill.props.style)).toMatchObject({
      backgroundColor: theme.colors.photoBadge,
      borderRadius: theme.radius.full,
      opacity: 1,
    });
    expect(backStyle.borderRadius).toBe(theme.radius.full);
    // 사진 위에서는 상단바 배경이 보이지 않는다
    expect(
      StyleSheet.flatten(
        screen.getByTestId("market-detail-header-bar").props.style,
      ),
    ).toMatchObject({ opacity: 0 });
    // 알약 여백만큼 바깥으로 당겨 아이콘·글자는 다른 화면 뒤로 버튼과 같은 자리
    expect(backStyle.marginLeft).toBe(-backStyle.paddingHorizontal);
    expect(backStyle.shadowOpacity).toBeUndefined();
    expect(backStyle.elevation).toBeUndefined();
    // 사진 위에서는 뒤로 버튼 글자가 흰색이라 어두운 그라데이션 위에서도 보인다
    expect(
      StyleSheet.flatten(screen.getByText("뒤로").props.style),
    ).toMatchObject({ color: theme.colors.onPrimary });
  });

  it("shows which photo is on screen and separates comments from the body", async () => {
    const detail = await marketService.fetchMarketDetail("1");
    jest.mocked(marketService.fetchMarketDetail).mockResolvedValueOnce({
      ...detail,
      images: [
        "https://example.com/a.jpg",
        "https://example.com/b.jpg",
        "https://example.com/c.jpg",
      ],
    });
    renderWithClient(<MarketDetailScreen />);
    await screen.findByText(
      "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
    );

    // 사진 아래 점 대신 "1 / 3" 장수 표시. 넘김이 멈추면 바뀐다
    expect(screen.getByText("1 / 3")).toBeTruthy();
    expect(
      StyleSheet.flatten(
        screen.getByTestId("market-photo-counter").props.style,
      ),
    ).toMatchObject({ backgroundColor: theme.colors.photoBadge });
    fireEvent(screen.getByTestId("market-hero-carousel"), "momentumScrollEnd", {
      nativeEvent: { contentOffset: { x: 750 * 2 } },
    });
    expect(screen.getByText("3 / 3")).toBeTruthy();

    // 본문과 댓글 사이 얇은 선, 댓글은 말풍선 없이 평평한 줄
    const comments = StyleSheet.flatten(
      screen.getByTestId("market-comments").props.style,
    );
    expect(comments).toMatchObject({
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
    });
    const row = StyleSheet.flatten(
      screen.getByTestId("market-comment-comment-1").props.style,
    );
    expect(row.flexDirection).toBe("row");
    expect(row.backgroundColor).toBeUndefined();
    // 글쓴이가 단 답글에만 '작성자' 표시
    expect(screen.getByTestId("market-comment-comment-4-author")).toBeTruthy();
    expect(screen.queryByTestId("market-comment-comment-1-author")).toBeNull();
    // 답글은 원 댓글 아래 들여 쓴다
    expect(
      StyleSheet.flatten(
        screen.getByTestId("market-comment-comment-4").props.style,
      ).paddingLeft,
    ).toBeGreaterThan(0);
    // 글쓴이에게는 댓글이 누구에게 보이는지 알린다
    expect(
      screen.getByText("댓글은 나와 댓글 쓴 분만 볼 수 있어요"),
    ).toBeTruthy();
    // 지운 최상위 댓글도 답글이 남아 있으면 대화가 이어진다
    expect(screen.getByText("네 연락드릴게요")).toBeTruthy();
    expect(screen.queryByTestId("market-comment-comment-3-reply")).toBeNull();
  });

  it("closes comment writing on a finished share", async () => {
    const detail = await marketService.fetchMarketDetail("1");
    jest.mocked(marketService.fetchMarketDetail).mockResolvedValueOnce({
      ...detail,
      isMine: false,
      status: "done",
    });
    renderWithClient(<MarketDetailScreen />);

    expect(await screen.findByTestId("market-comment-closed")).toBeTruthy();
    expect(screen.queryByTestId("market-comment-input")).toBeNull();
    expect(screen.getByTestId("market-comment-comment-1")).toBeTruthy();
    expect(screen.queryByTestId("market-comment-comment-1-reply")).toBeNull();
  });

  it("asks before a reply throws away a typed comment", async () => {
    const detail = await marketService.fetchMarketDetail("1");
    jest
      .mocked(marketService.fetchMarketDetail)
      .mockResolvedValueOnce({ ...detail, isMine: false });
    renderWithClient(<MarketDetailScreen />);

    fireEvent.changeText(
      await screen.findByTestId("market-comment-input"),
      "아직 있나요?",
    );
    fireEvent.press(screen.getByTestId("market-comment-comment-1-reply"));
    expect(screen.getByText("쓰던 글을 지울까요?")).toBeTruthy();
    fireEvent.press(screen.getByText("계속 쓰기"));
    expect(screen.getByDisplayValue("아직 있나요?")).toBeTruthy();

    fireEvent.press(screen.getByTestId("market-comment-comment-1-reply"));
    fireEvent.press(screen.getByText("지우기"));
    expect(screen.getByTestId("market-comment-input").props.value).toBe("");
    expect(screen.getByText("답글 취소")).toBeTruthy();
  });

  it("hides the photo counter when the share has no photos", async () => {
    renderWithClient(<MarketDetailScreen />);
    await screen.findByText(
      "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
    );
    expect(screen.queryByTestId("market-photo-counter")).toBeNull();
  });

  it("fades in the header bar behind the fixed back pill when scrolling past the market photo", async () => {
    renderWithClient(<MarketDetailScreen />);
    await screen.findByText(
      "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
    );

    const header = screen.getByTestId("market-detail-sticky-header");
    // 빈 자리는 아래 본문이 눌리게 둔다
    expect(header.props.pointerEvents).toBe("box-none");

    fireEvent.scroll(screen.getByTestId("market-detail-scroll"), {
      nativeEvent: { contentOffset: { y: 800 } },
    });

    // 사진을 지나면 깔릴 상단바 배경(화면 배경색). 투명도는 스크롤에 맞춰 바뀐다(headerFadeProgress)
    expect(
      StyleSheet.flatten(
        screen.getByTestId("market-detail-header-bar").props.style,
      ),
    ).toMatchObject({ backgroundColor: theme.colors.bg });
    // 본문색 글자 한 벌은 읽기 도구에 숨겨 "뒤로"가 한 번만 읽힌다
    expect(screen.getAllByText("뒤로")).toHaveLength(1);
    // 제목("나눔")은 넣지 않는다
    expect(screen.queryByText("나눔")).toBeNull();
    // 버튼 자리·크기는 그대로
    expect(
      StyleSheet.flatten(screen.getByLabelText("뒤로").props.style),
    ).toMatchObject({
      paddingHorizontal: theme.spacing[3],
      marginLeft: -theme.spacing[3],
    });
  });

  it("creates a comment on someone else's market post", async () => {
    const detail = await marketService.fetchMarketDetail("1");
    jest.mocked(marketService.fetchMarketDetail).mockResolvedValue({
      ...detail,
      isMine: false,
      comments: [],
    });
    renderWithClient(<MarketDetailScreen />);

    await screen.findByText(
      "아이 장난감 정리하면서 나눔합니다 (블록·인형 30점)",
    );
    // 다른 사람에게는 내 댓글이 보이지 않는다고 알린다
    expect(screen.getByText("댓글은 글쓴이와 나만 볼 수 있어요")).toBeTruthy();
    fireEvent.changeText(
      screen.getByPlaceholderText("댓글을 입력해주세요"),
      "새로 등록한 댓글",
    );
    fireEvent.press(screen.getByLabelText("댓글 등록"));

    await waitFor(() =>
      expect(marketService.createMarketComment).toHaveBeenCalledWith({
        marketId: "1",
        content: "새로 등록한 댓글",
      }),
    );
    await waitFor(() =>
      expect(
        screen.getByPlaceholderText("댓글을 입력해주세요").props.value,
      ).toBe(""),
    );
  });

  it("lets the post author reply only through a comment's reply button", async () => {
    renderWithClient(<MarketDetailScreen />);

    await screen.findByText("혹시 주일 예배 후 수령 가능할까요?");
    // 글쓴이는 새 댓글을 쓰지 않고 받은 댓글에 답글로 대화한다
    expect(
      screen.getByPlaceholderText("받은 댓글에 '답글 달기'로 대화해요").props
        .editable,
    ).toBe(false);

    fireEvent.press(screen.getByTestId("market-comment-comment-2-reply"));
    fireEvent.changeText(
      screen.getByPlaceholderText("박한나님에게 답글 달기"),
      "주일 예배 후 로비에서 드릴게요",
    );
    fireEvent.press(screen.getByLabelText("답글 등록"));

    expect(
      await screen.findByText("주일 예배 후 로비에서 드릴게요"),
    ).toBeTruthy();
    expect(marketService.createMarketComment).toHaveBeenCalledWith({
      marketId: "1",
      content: "주일 예배 후 로비에서 드릴게요",
      parentId: "comment-2",
    });
    expect(
      await screen.findByPlaceholderText("받은 댓글에 '답글 달기'로 대화해요"),
    ).toBeTruthy();
  });

  it("edits an owned comment from the market detail screen", async () => {
    renderWithClient(<MarketDetailScreen />);

    await screen.findByText("아직 남아있을까요? 늦었지만 가능하면 부탁드려요.");
    fireEvent.press(screen.getByTestId("market-comment-comment-4-edit"));
    fireEvent.changeText(
      screen.getByPlaceholderText("댓글을 수정해주세요"),
      "수정된 댓글 내용",
    );
    fireEvent.press(screen.getByLabelText("댓글 수정"));

    expect(await screen.findByText("수정된 댓글 내용")).toBeTruthy();
    await waitFor(() =>
      expect(
        screen.getByPlaceholderText("받은 댓글에 '답글 달기'로 대화해요").props
          .value,
      ).toBe(""),
    );
  });

  it("deletes an owned comment after confirmation", async () => {
    renderWithClient(<MarketDetailScreen />);

    await screen.findByTestId("market-comment-comment-4-delete");
    const deletedBefore = screen.getAllByText("삭제된 댓글이에요").length;
    fireEvent.press(screen.getByTestId("market-comment-comment-4-delete"));
    // 시스템 알림이 아니라 앱 확인 창으로 묻는다
    expect(screen.getByText("댓글을 삭제할까요?")).toBeTruthy();
    fireEvent.press(screen.getAllByText("삭제").at(-1)!);

    await waitFor(
      () =>
        expect(screen.getAllByText("삭제된 댓글이에요")).toHaveLength(
          deletedBefore + 1,
        ),
      { timeout: 5000 },
    );
    expect(screen.queryByTestId("market-comment-comment-4-delete")).toBeNull();
  });

  it("reports someone else's market post from the ⋯ menu", async () => {
    const submitReport = jest
      .spyOn(reportService, "submitReport")
      .mockResolvedValue(undefined);
    const detail = await marketService.fetchMarketDetail("1");
    jest
      .mocked(marketService.fetchMarketDetail)
      .mockResolvedValueOnce({ ...detail, isMine: false });
    renderWithClient(<MarketDetailScreen />);

    fireEvent.press(await screen.findByTestId("market-more-button"));
    expect(screen.queryByTestId("market-manage-button")).toBeNull();
    fireEvent.press(await screen.findByTestId("market-other-sheet-report"));
    fireEvent.press(await screen.findByText("광고·도배"));
    fireEvent.press(screen.getByTestId("radio-sheet-confirm"));

    await waitFor(() =>
      expect(submitReport).toHaveBeenCalledWith(
        expect.objectContaining({
          targetType: "SHARE",
          targetId: "1",
          reason: "SPAM",
        }),
      ),
    );
    expect(
      await screen.findByText("신고가 접수됐어요. 확인 후 조치할게요."),
    ).toBeTruthy();
    // 댓글 ⋯ 신고는 남의 댓글에만(지운 댓글·내 댓글 제외)
    expect(screen.getAllByLabelText("댓글 메뉴")).toHaveLength(2);
  });

  it("deletes an owned market post and returns to the market list", async () => {
    const replace = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ replace } as never);
    renderWithClient(<MarketDetailScreen />);

    // 상단바 ⋯ → 관리 시트에서 고른다
    fireEvent.press(await screen.findByTestId("market-manage-button"));
    const sheet = await screen.findByTestId("market-manage-sheet");
    expect(
      within(sheet)
        .getAllByRole("button")
        .map((button) => button.props.accessibilityLabel),
    ).toEqual(["수정", "상태 변경", "삭제"]);
    fireEvent.press(screen.getByTestId("market-manage-sheet-delete"));
    expect(await screen.findByText("나눔 글을 삭제할까요?")).toBeTruthy();
    fireEvent.press(screen.getAllByText("삭제").at(-1)!);

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/market"), {
      timeout: 5000,
    });
  });

  it("says so when deleting a market post fails", async () => {
    const replace = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ replace } as never);
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    jest
      .spyOn(marketService, "deleteMarketPost")
      .mockRejectedValueOnce(new Error("network"));
    renderWithClient(<MarketDetailScreen />);

    fireEvent.press(await screen.findByTestId("market-manage-button"));
    fireEvent.press(await screen.findByTestId("market-manage-sheet-delete"));
    fireEvent.press(await screen.findByTestId("confirm-dialog-confirm"));

    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith(
        "삭제 실패",
        "나눔 글을 삭제하지 못했어요. 다시 시도해주세요.",
      ),
    );
    expect(replace).not.toHaveBeenCalled();
    alert.mockRestore();
  });
});
