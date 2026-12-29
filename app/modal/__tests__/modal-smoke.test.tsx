import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Keyboard, StyleSheet } from "react-native";
import GroupNewModal from "../group-new";
import MarketNewModal from "../market-new";
import PrayerNewModal from "../prayer-new";
import VolunteerNewModal from "../volunteer-new";
import { ConfirmDialog, ModalFormTextInput } from "../../../src/components/ui";
import { theme } from "../../../src/constants/theme";
import { renderWithClient } from "../../../src/test/renderWithClient";
import * as groupService from "../../../src/services/groupService";
import * as marketService from "../../../src/services/marketService";
import * as prayerService from "../../../src/services/prayerService";

// 창 닫힘 막기(usePreventRemove)는 네비게이터가 있어야 돌아서, 받은 값·콜백만 붙잡아 둔다.
const mockPreventRemove: {
  enabled: boolean;
  callback?: (event: { data: { action: { type: string } } }) => void;
} = { enabled: false };
jest.mock("expo-router/react-navigation", () => ({
  usePreventRemove: (
    enabled: boolean,
    callback: (event: { data: { action: { type: string } } }) => void,
  ) => {
    mockPreventRemove.enabled = enabled;
    mockPreventRemove.callback = callback;
  },
}));

// 사진 축소는 resizeImage 단위 테스트에서 검증한다. 화면 테스트에선 원본 그대로.
jest.mock("../../../src/lib/resizeImage", () => ({
  prepareImageForUpload: jest.fn(),
  resizeImageForUpload: jest.fn(async (uri: string) => uri),
}));

function countFocusRings() {
  return screen.root.findAll(
    (node) =>
      typeof node.type === "string" &&
      StyleSheet.flatten(node.props.style)?.borderColor ===
        theme.colors.primary &&
      StyleSheet.flatten(node.props.style)?.borderWidth === 2,
  ).length;
}

/** 안드로이드 뒤로·iOS 밀어 닫기처럼 창을 닫으려는 동작을 흉내 낸다. */
function attemptNativeBack(type = "GO_BACK") {
  act(() => mockPreventRemove.callback?.({ data: { action: { type } } }));
}

/** 나눔 1단계(사진·제목)를 채우고 다음으로. */
async function fillMarketStep1() {
  jest
    .mocked(ImagePicker.requestMediaLibraryPermissionsAsync)
    .mockResolvedValue({ granted: true } as never);
  jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({
    canceled: false,
    assets: [{ uri: "file://market.jpg" }],
  } as never);
  fireEvent.press(screen.getByLabelText("사진 추가"));
  await waitFor(() => expect(screen.getByText("사진 1/5")).toBeTruthy());
  fireEvent.changeText(screen.getByLabelText("나눔 제목"), "새 나눔");
  fireEvent.press(screen.getByTestId("market-new-next"));
}

/** 소모임 1단계(카테고리·이름·설명)를 채우고 다음으로. */
function fillGroupStep1(name = "새 소모임", category = "HOBBY_CULTURE") {
  // 카테고리는 미리 골라 두지 않는다
  fireEvent.press(screen.getByTestId(`group-form-category-${category}`));
  fireEvent.changeText(screen.getByLabelText("소모임 이름"), name);
  fireEvent.changeText(
    screen.getByLabelText("소모임 설명"),
    "함께 말씀을 나누는 모임입니다.",
  );
  fireEvent.press(screen.getByTestId("group-new-next"));
}

describe("modal smoke screens", () => {
  const router = { back: jest.fn(), push: jest.fn(), replace: jest.fn() };
  const navigation = { dispatch: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
    mockPreventRemove.enabled = false;
    mockPreventRemove.callback = undefined;
    jest.mocked(useRouter).mockReturnValue(router as never);
    jest.mocked(useNavigation).mockReturnValue(navigation as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({} as never);
    jest.spyOn(Keyboard, "dismiss");
    jest.spyOn(prayerService, "fetchPrayerCategories").mockResolvedValue([]);
    jest.spyOn(marketService, "fetchMarketCategories").mockResolvedValue([
      { code: "CLOTHING_ACC", name: "의류·잡화" },
      { code: "APPLIANCE_FURNITURE", name: "가전·가구" },
      { code: "BOOK_STATIONERY", name: "도서·문구" },
      { code: "BABY_KIDS", name: "유아·아동용품" },
      { code: "OTHER", name: "기타" },
    ]);
  });

  it("renders the market create modal", () => {
    renderWithClient(<MarketNewModal />);

    // 1단계(사진·제목)만 보이고 아래 버튼은 '다음'.
    expect(screen.getAllByText("나눔 등록")).toHaveLength(1);
    expect(screen.getByText("1/3")).toBeTruthy();
    expect(screen.getByText("사진과 제목을 넣어주세요")).toBeTruthy();
    expect(screen.getByTestId("market-new-next")).toBeTruthy();
    // 첫 단계 TopBar 는 뒤로 대신 닫기(×).
    expect(screen.getByLabelText("닫기")).toBeTruthy();
    expect(screen.queryByLabelText("뒤로")).toBeNull();
    expect(screen.getByLabelText("사진 추가")).toBeTruthy();
    expect(
      // 바텀 모달 위 여백 20 은 반투명 상단바(진행 막대 포함)가 안전 영역 없이 둔다.
      StyleSheet.flatten(screen.getByTestId("market-form-header").props.style),
    ).toMatchObject({ position: "absolute", paddingTop: theme.layout.screenX });
    expect(screen.getByText("사진 0/5")).toBeTruthy();
    expect(screen.queryByText("사용감 있음")).toBeNull();
    expect(screen.getByPlaceholderText("제목을 입력해주세요")).toBeTruthy();

    const titleInput = screen.getByLabelText("나눔 제목");
    expect(StyleSheet.flatten(titleInput.props.style)).toMatchObject({
      minHeight: 48,
    });
    const ringsBeforeFocus = countFocusRings();
    fireEvent(titleInput, "focus");
    expect(StyleSheet.flatten(titleInput.props.style)).toMatchObject({
      outlineColor: "transparent",
      outlineWidth: 0,
    });
    // 포커스 테두리는 입력창 위에 겹쳐 그리는 공통 InputSurface 고리(2px primary)
    expect(countFocusRings()).toBe(ringsBeforeFocus + 1);
  });

  it("renders the group create modal", () => {
    renderWithClient(<GroupNewModal />);

    expect(screen.getAllByText("소모임 개설")).toHaveLength(1);
    expect(screen.getByText("1/2")).toBeTruthy();
    expect(screen.getByText("어떤 모임인가요?")).toBeTruthy();
    expect(screen.getByLabelText("닫기")).toBeTruthy();
    expect(screen.queryByText("닫기")).toBeNull();
    expect(
      // 바텀 모달 위 여백 20 은 반투명 상단바(진행 막대 포함)가 안전 영역 없이 둔다.
      StyleSheet.flatten(screen.getByTestId("group-form-header").props.style),
    ).toMatchObject({ position: "absolute", paddingTop: theme.layout.screenX });
    expect(screen.getByText("운동·건강")).toBeTruthy();
    expect(
      screen.getByPlaceholderText("소모임 이름을 입력해주세요"),
    ).toBeTruthy();
    // 어떻게 모이는지는 2단계에서 묻는다
    expect(screen.queryByLabelText("소모임 최대인원")).toBeNull();
    // 서버 코드가 없는 카테고리는 보이지 않는다.
    ["봉사", "목장", "선교", "카풀"].forEach((label) =>
      expect(screen.queryByText(label)).toBeNull(),
    );

    const nameInput = screen.getByLabelText("소모임 이름");
    expect(StyleSheet.flatten(nameInput.props.style)).toMatchObject({
      minHeight: 48,
    });
    fireEvent(nameInput, "focus");
    expect(StyleSheet.flatten(nameInput.props.style)).toMatchObject({
      outlineColor: "transparent",
      outlineWidth: 0,
    });
    // 포커스 테두리는 입력창 위에 겹쳐 그리는 공통 InputSurface 고리(2px primary)
    expect(countFocusRings()).toBe(1);
  });

  it("asks how the group meets on step 2, marking schedule and place as optional", () => {
    renderWithClient(<GroupNewModal />);

    // 카테고리는 골라 두지 않는다. 고르지 않으면 넘어가지 않는다
    fireEvent.press(screen.getByTestId("group-new-next"));
    expect(screen.getByText("카테고리를 골라주세요.")).toBeTruthy();
    fireEvent.press(screen.getByTestId("group-form-category-HOBBY_CULTURE"));
    expect(screen.queryByText("카테고리를 골라주세요.")).toBeNull();
    // 1단계 검사를 통과해야 넘어간다. 오류는 맨 아래가 아니라 그 입력칸 바로 아래에 보인다
    fireEvent.press(screen.getByTestId("group-new-next"));
    expect(screen.getByText("소모임명은 2~20자로 입력해주세요.")).toBeTruthy();
    expect(screen.getByText("1/2")).toBeTruthy();
    // 이름을 고치면 이름 오류가 사라지고, 짧은 설명은 설명 칸 오류로 알린다
    fireEvent.changeText(screen.getByLabelText("소모임 이름"), "새 소모임");
    expect(screen.queryByText("소모임명은 2~20자로 입력해주세요.")).toBeNull();
    fireEvent.changeText(screen.getByLabelText("소모임 설명"), "짧음");
    fireEvent.press(screen.getByTestId("group-new-next"));
    expect(screen.getByText("설명은 5~200자로 입력해주세요.")).toBeTruthy();
    expect(screen.getByText("1/2")).toBeTruthy();

    fillGroupStep1();
    expect(screen.getByText("2/2")).toBeTruthy();
    expect(screen.getByText("어떻게 모이나요?")).toBeTruthy();
    expect(screen.getAllByText("비워도 돼요")).toHaveLength(2);
    expect(screen.getAllByText("소모임 개설")).toHaveLength(2);
    const capacityInput = screen.getByLabelText("소모임 최대인원");
    expect(StyleSheet.flatten(capacityInput.props.style)).toMatchObject({
      height: 52,
    });
    // 일정·장소는 선택 입력이고, 가입 승인은 고르지 않는다(항상 바로 가입) (#301)
    expect(screen.getByLabelText("모임 일정").props.value).toBe("");
    expect(screen.getByLabelText("모임 장소").props.value).toBe("");
    fireEvent.press(screen.getByText("매주 토요일"));
    expect(screen.getByLabelText("모임 일정").props.value).toBe("매주 토요일");
    expect(screen.queryByTestId("group-form-requires-approval")).toBeNull();
    expect(screen.queryByText("가입 승인 받기")).toBeNull();
  });

  it("shows a loading placeholder while market categories are loading", async () => {
    jest
      .spyOn(marketService, "fetchMarketCategories")
      .mockReturnValue(new Promise(() => {}));
    renderWithClient(<MarketNewModal />);
    await fillMarketStep1();

    expect(screen.getByTestId("market-form-categories-loading")).toBeTruthy();
  });

  it("submits a valid market form and opens the created detail", async () => {
    jest.spyOn(marketService, "createMarketPost").mockResolvedValueOnce({
      id: "mock-market-1",
      thumbSeed: 1,
      images: ["file://market.jpg"],
      title: "새 나눔",
      content: "깨끗하게 사용한 물품입니다.",
      categoryCode: "OTHER",
      conditionLabel: "사용감 있음",
      status: "sharing",
      authorName: "김은혜",
      createdAt: "2026-12-01T10:00:00",
      isMine: true,
      comments: [],
    });
    renderWithClient(<MarketNewModal />);

    await fillMarketStep1();
    expect(screen.getByText("2/3")).toBeTruthy();
    expect(screen.getByLabelText("뒤로")).toBeTruthy();
    // 카테고리를 고르지 않으면 다음으로 가지 않는다
    fireEvent.press(screen.getByTestId("market-new-next"));
    expect(screen.getByText("카테고리를 골라주세요.")).toBeTruthy();
    // 카테고리 칩은 서버 목록으로 그린다
    fireEvent.press(await screen.findByText("기타"));
    expect(screen.queryByText("카테고리를 골라주세요.")).toBeNull();
    fireEvent.press(screen.getByTestId("market-new-next"));
    expect(screen.getByText("3/3")).toBeTruthy();
    // 빠진 칸은 그 칸 아래에 알린다
    fireEvent.press(screen.getByTestId("market-new"));
    expect(screen.getByText("수령 장소를 입력해주세요.")).toBeTruthy();
    expect(screen.queryByTestId("market-form-screen-error")).toBeNull();
    fireEvent.changeText(screen.getByLabelText("나눔 수령 장소"), "교회 로비");
    fireEvent.press(screen.getByTestId("market-new"));
    expect(
      screen.getByText("상세 설명은 5~500자로 입력해주세요."),
    ).toBeTruthy();
    fireEvent.changeText(
      screen.getByLabelText("나눔 상세 설명"),
      "깨끗하게 사용한 물품입니다.",
    );
    fireEvent.press(screen.getByTestId("market-new"));

    // 창을 닫고 목록 위에 상세를 쌓는다(뒤로가기가 목록으로 가게)
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith(
        expect.stringMatching(/^\/market\/mock-market-/),
      ),
    );
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();
    expect(marketService.createMarketPost).toHaveBeenCalledWith(
      expect.objectContaining({ category: "OTHER" }),
    );
  });

  it("fills the market edit modal with the real post, not sample values", async () => {
    // id 가 넘어오면 수정 화면이고, 서버 글 내용으로 채운다
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: "42" } as never);
    jest.spyOn(marketService, "fetchMarketDetail").mockResolvedValue({
      id: "42",
      thumbSeed: 1,
      images: ["https://example.com/share/42.jpg"],
      imageItems: [{ id: "7", url: "https://example.com/share/42.jpg" }],
      location: "교회 1층 로비",
      title: "겨울 패딩 나눔",
      content: "한 번 입은 패딩입니다.",
      categoryCode: "CLOTHING_ACC",
      conditionLabel: "새것",
      status: "sharing",
      authorName: "김은혜",
      createdAt: "2026-12-01T10:00:00",
      isMine: true,
      comments: [],
    });
    const update = jest
      .spyOn(marketService, "updateMarketPost")
      .mockResolvedValue({} as never);

    renderWithClient(<MarketNewModal />);

    await waitFor(() =>
      expect(screen.getByLabelText("나눔 제목").props.value).toBe(
        "겨울 패딩 나눔",
      ),
    );
    expect(screen.getByText("나눔 수정")).toBeTruthy();
    // 수정에서도 사진을 더하거나 뺄 수 있다
    expect(screen.getByTestId("market-photo-0")).toBeTruthy();
    expect(screen.getByTestId("market-photo-add")).toBeTruthy();
    fireEvent.press(screen.getByTestId("market-new-next"));
    fireEvent.press(screen.getByTestId("market-new-next"));
    expect(screen.getByLabelText("나눔 상세 설명").props.value).toBe(
      "한 번 입은 패딩입니다.",
    );
    expect(screen.getByDisplayValue("교회 1층 로비")).toBeTruthy();
    expect(
      screen.queryByDisplayValue("아이 장난감 정리하면서 나눔합니다"),
    ).toBeNull();

    fireEvent.press(screen.getByText("저장하기"));
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith({
        marketId: "42",
        title: "겨울 패딩 나눔",
        description: "한 번 입은 패딩입니다.",
        category: "CLOTHING_ACC",
        condition: "새것",
        location: "교회 1층 로비",
        images: ["https://example.com/share/42.jpg"],
        existingImages: [{ id: "7", url: "https://example.com/share/42.jpg" }],
      }),
    );
    // 수정은 모달만 닫아 연 곳(탭·마이페이지)의 상세로 돌아간다
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("submits a valid group form and opens the created detail", async () => {
    jest.spyOn(groupService, "createGroup").mockResolvedValueOnce({
      id: "mock-group-1",
      name: "새 소모임",
      description: "함께 말씀을 나누는 모임입니다.",
      category: "SPORTS_HEALTH",
      schedule: "",
      location: "",
      requiresApproval: false,
      memberList: [],
      pendingMembers: [],
      myApplicationStatus: null,
      currentMembers: 1,
      maxMembers: 10,
      status: "open",
      leaderName: "김은혜",
      isLeader: true,
      isJoined: true,
      members: ["김은혜"],
      notices: [],
    });
    renderWithClient(<GroupNewModal />);

    fillGroupStep1();
    fireEvent.press(screen.getByTestId("group-new"));

    // 창을 닫고 목록 위에 상세를 쌓는다(뒤로가기가 목록으로 가게)
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith(
        expect.stringMatching(/^\/group\/mock-group-/),
      ),
    );
    expect(router.back).toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("creates a volunteer in two steps with a start~end time from the wheel", async () => {
    jest.spyOn(groupService, "fetchGroupCategories").mockResolvedValue([
      { code: "PRAYER", name: "기도모임" },
      { code: "ETC", name: "기타" },
    ]);
    const create = jest
      .spyOn(groupService, "createGroup")
      .mockResolvedValue({ id: "77" } as never);
    renderWithClient(<VolunteerNewModal />);

    // 1단계: 이름·내용. 소모임 개설처럼 단계 표시가 있다
    expect(screen.getByText("1/2")).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText("봉사 이름"), "성탄 주방 봉사");
    fireEvent.press(screen.getByTestId("volunteer-submit-next"));
    expect(
      await screen.findByText("봉사 내용은 5~200자로 입력해주세요."),
    ).toBeTruthy();
    fireEvent.changeText(
      screen.getByLabelText("봉사 내용"),
      "식사 준비와 정리를 도와요.",
    );
    fireEvent.press(screen.getByTestId("volunteer-submit-next"));

    // 2단계: 날짜를 안 고르면 막는다
    expect(await screen.findByText("언제·어디서 하나요?")).toBeTruthy();
    fireEvent.press(screen.getByTestId("volunteer-submit"));
    expect(await screen.findByText("날짜를 골라주세요.")).toBeTruthy();
    expect(create).not.toHaveBeenCalled();

    fireEvent.press(screen.getByTestId("volunteer-form-date"));
    const today = new Date();
    fireEvent.press((await screen.findAllByText(String(today.getDate())))[0]);

    // 시작을 오후 11:50 으로 고르면 그날 안에 끝을 채울 수 없어 끝은 비워 둔다
    fireEvent.press(screen.getByTestId("volunteer-form-start"));
    fireEvent.press(
      await screen.findByTestId("volunteer-time-wheel-meridiem-오후"),
    );
    fireEvent.press(screen.getByTestId("volunteer-time-wheel-hour-11"));
    fireEvent.press(screen.getByTestId("volunteer-time-wheel-minute-50"));
    fireEvent.press(screen.getByTestId("volunteer-time-confirm"));
    await waitFor(() =>
      expect(screen.getByLabelText("끝 시간 고르기")).toBeTruthy(),
    );
    expect(screen.queryByTestId("volunteer-form-duration")).toBeNull();

    // 시작: 바퀴에서 오후 · 2시 · 00분 → 확인. 끝은 2시간 뒤로 채워진다
    fireEvent.press(screen.getByTestId("volunteer-form-start"));
    fireEvent.press(
      await screen.findByTestId("volunteer-time-wheel-meridiem-오후"),
    );
    fireEvent.press(screen.getByTestId("volunteer-time-wheel-hour-2"));
    fireEvent.press(screen.getByTestId("volunteer-time-wheel-minute-00"));
    fireEvent.press(screen.getByTestId("volunteer-time-confirm"));
    expect(
      await screen.findByTestId("volunteer-form-duration"),
    ).toHaveTextContent("오후 2:00부터 오후 4:00까지 · 2시간");

    // 끝: 5시 30분으로. 시작보다 이른 시각이면 확인을 막는다
    fireEvent.press(screen.getByTestId("volunteer-form-end"));
    fireEvent.press(await screen.findByTestId("volunteer-time-wheel-hour-1"));
    expect(
      await screen.findByText("끝 시간은 시작보다 늦어야 해요."),
    ).toBeTruthy();
    fireEvent.press(screen.getByTestId("volunteer-time-wheel-hour-5"));
    fireEvent.press(screen.getByTestId("volunteer-time-wheel-minute-30"));
    fireEvent.press(screen.getByTestId("volunteer-time-confirm"));
    expect(
      await screen.findByTestId("volunteer-form-duration"),
    ).toHaveTextContent(/3시간 30분/);

    fireEvent.changeText(screen.getByLabelText("봉사 장소"), "본당 주방");
    // 필요한 인원은 개설자를 빼고 센다. 1명까지 줄일 수 있다
    expect(screen.getByText(/필요한 인원/)).toBeTruthy();
    expect(screen.getByLabelText("봉사 필요한 인원").props.value).toBe("10");
    fireEvent.changeText(screen.getByLabelText("봉사 필요한 인원"), "1");
    expect(
      screen.getByLabelText("1명 줄이기").props.accessibilityState,
    ).toMatchObject({ disabled: true });
    fireEvent.changeText(screen.getByLabelText("봉사 필요한 인원"), "10");
    // 신청 승인은 고르지 않는다(항상 바로 신청)
    expect(screen.queryByTestId("volunteer-form-requires-approval")).toBeNull();
    fireEvent.press(screen.getByTestId("volunteer-submit"));

    await waitFor(() => expect(create).toHaveBeenCalled());
    expect(create.mock.calls[0][0]).toMatchObject({
      kind: "service",
      name: "성탄 주방 봉사",
      category: "ETC",
      location: "본당 주방",
      requiresApproval: false,
      // 필요한 인원 10명 + 개설자 1명
      maxMembers: 11,
      schedule: expect.stringMatching(
        /^\d{4}\.\d{2}\.\d{2} \(.\) 오후 2:00 ~ 오후 5:30$/,
      ),
    });
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/volunteer/77"),
    );
  });

  it("shows every server category as a big tile and sends the chosen code (BUG-43)", async () => {
    jest.spyOn(groupService, "fetchGroupCategories").mockResolvedValue([
      { code: "WORSHIP_STUDY", name: "성경공부·예배" },
      { code: "PRAYER", name: "기도모임" },
      { code: "HOBBY_CULTURE", name: "취미·문화" },
      { code: "SPORTS_HEALTH", name: "운동·건강" },
      { code: "MUSIC", name: "찬양·음악" },
      { code: "OTHER", name: "기타" },
    ]);
    const create = jest
      .spyOn(groupService, "createGroup")
      .mockRejectedValueOnce(new Error("stop"));
    renderWithClient(<GroupNewModal />);

    // 가로로 미는 한 줄이 아니라 두 줄로 놓은 큰 칸이라 모두 보인다
    expect(await screen.findByTestId("group-form-category-MUSIC")).toBeTruthy();
    expect(screen.getByTestId("group-form-category-tiles")).toBeTruthy();
    expect(screen.queryByTestId("group-form-category-scroll")).toBeNull();

    fillGroupStep1("찬양 모임", "MUSIC");
    fireEvent.press(screen.getByTestId("group-new"));
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({ category: "MUSIC" }),
      ),
    );
  });

  it("finds a desired manager in a centered popup and sends the chosen member", async () => {
    const search = jest
      .spyOn(groupService, "searchGroupManagerCandidates")
      .mockResolvedValue([
        { userId: "u1", userName: "홍길동", mokjangName: "은혜목장" },
        { userId: "u2", userName: "홍길동B", mokjangName: "사랑목장" },
      ]);
    const create = jest
      .spyOn(groupService, "createGroup")
      .mockRejectedValueOnce(new Error("stop"));
    renderWithClient(<GroupNewModal />);
    fillGroupStep1();

    fireEvent.press(screen.getByTestId("group-form-manager"));
    expect(screen.getByTestId("manager-search-dialog")).toBeTruthy();
    // 검색하기 전에는 직접 입력 버튼이 없다
    expect(screen.queryByTestId("manager-search-manual")).toBeNull();

    fireEvent.changeText(screen.getByLabelText("담당자 이름"), "홍길동");
    fireEvent.press(screen.getByTestId("manager-search-submit"));
    expect(await screen.findByText("홍길동B · 사랑목장")).toBeTruthy();
    expect(search).toHaveBeenCalledWith("홍길동");
    expect(
      screen.getByText("찾는 분이 없나요? '홍길동'으로 입력하기"),
    ).toBeTruthy();

    fireEvent.press(screen.getByTestId("manager-candidate-u1"));
    await waitFor(() =>
      expect(screen.queryByTestId("manager-search-dialog")).toBeNull(),
    );
    expect(screen.getByText("홍길동 · 은혜목장")).toBeTruthy();

    fireEvent.press(screen.getByTestId("group-new"));
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({
          desiredManager: {
            kind: "member",
            userId: "u1",
            userName: "홍길동",
            mokjangName: "은혜목장",
          },
        }),
      ),
    );
  });

  it("lets the leader type a desired manager's name after searching, and clear it", async () => {
    jest
      .spyOn(groupService, "searchGroupManagerCandidates")
      .mockResolvedValue([]);
    renderWithClient(<GroupNewModal />);
    fillGroupStep1();

    fireEvent.press(screen.getByTestId("group-form-manager"));
    fireEvent.changeText(screen.getByLabelText("담당자 이름"), "김철수");
    fireEvent.press(screen.getByTestId("manager-search-submit"));
    expect(
      await screen.findByText("'김철수' 이름의 회원을 찾지 못했어요."),
    ).toBeTruthy();
    fireEvent.press(screen.getByTestId("manager-search-manual"));

    await waitFor(() =>
      expect(screen.getByText("김철수 (직접 입력)")).toBeTruthy(),
    );
    fireEvent.press(screen.getByLabelText("희망 담당자 지우기"));
    expect(screen.queryByText("김철수 (직접 입력)")).toBeNull();
    expect(screen.getByTestId("group-form-manager")).toBeTruthy();
  });

  it("does not preselect a category and shows the server's 기타 only once", async () => {
    jest.spyOn(groupService, "fetchGroupCategories").mockResolvedValue([
      { code: "PRAYER", name: "기도모임" },
      { code: "ETC", name: "기타" },
    ]);
    const create = jest
      .spyOn(groupService, "createGroup")
      .mockRejectedValueOnce(new Error("stop"));
    renderWithClient(<GroupNewModal />);

    expect(await screen.findByTestId("group-form-category-ETC")).toBeTruthy();
    expect(screen.getAllByText("기타")).toHaveLength(1);
    expect(screen.queryByTestId("group-form-category-OTHER")).toBeNull();
    expect(
      screen.getByTestId("group-form-category-ETC").props.accessibilityState,
    ).toMatchObject({ selected: false });

    fillGroupStep1("새 모임", "ETC");
    fireEvent.press(screen.getByTestId("group-new"));
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({ category: "ETC" }),
      ),
    );
  });

  it("keeps a category the person picked even if the server list lacks it", async () => {
    let resolve: (v: { code: string; name: string }[]) => void = () => {};
    jest
      .spyOn(groupService, "fetchGroupCategories")
      .mockReturnValue(new Promise((r) => (resolve = r)));
    const create = jest
      .spyOn(groupService, "createGroup")
      .mockRejectedValueOnce(new Error("stop"));
    renderWithClient(<GroupNewModal />);

    // 서버 목록이 오기 전 기본 칩에서 고른다
    fireEvent.press(
      await screen.findByTestId("group-form-category-HOBBY_CULTURE"),
    );
    await act(async () => resolve([{ code: "ETC", name: "기타" }]));

    expect(
      screen.getByTestId("group-form-category-HOBBY_CULTURE"),
    ).toBeTruthy();
    fillGroupStep1("새 모임");
    fireEvent.press(screen.getByTestId("group-new"));
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({ category: "HOBBY_CULTURE" }),
      ),
    );
  });

  it("updates capacity with the −/+ stepper, without preset chips", () => {
    jest.useFakeTimers();
    renderWithClient(<GroupNewModal />);
    fillGroupStep1();

    const capacityInput = screen.getByLabelText("소모임 최대인원");
    expect(capacityInput.props.value).toBe("10");
    // 미리 정한 인원 칩은 없다
    expect(screen.queryByText("20명")).toBeNull();

    fireEvent.press(screen.getByLabelText("1명 늘리기"));
    expect(screen.getByLabelText("소모임 최대인원").props.value).toBe("11");
    fireEvent.press(screen.getByLabelText("1명 줄이기"));
    expect(screen.getByLabelText("소모임 최대인원").props.value).toBe("10");

    // 꾹 누르고 있으면 계속 늘어나고, 손을 떼면 멈춘다
    fireEvent(screen.getByLabelText("1명 늘리기"), "pressIn");
    act(() => jest.advanceTimersByTime(400 + 90 * 3));
    fireEvent(screen.getByLabelText("1명 늘리기"), "pressOut");
    fireEvent.press(screen.getByLabelText("1명 늘리기"));
    expect(screen.getByLabelText("소모임 최대인원").props.value).toBe("14");

    // 직접 입력도 된다. 숫자만 받는다
    fireEvent.changeText(screen.getByLabelText("소모임 최대인원"), "3a0");
    expect(screen.getByLabelText("소모임 최대인원").props.value).toBe("30");
    jest.useRealTimers();
  });

  it("fills the group edit modal with the real group, not sample values", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: "7" } as never);
    jest.spyOn(groupService, "fetchGroupDetail").mockResolvedValue({
      id: "7",
      name: "수요 기도회",
      description: "수요일 저녁에 함께 기도합니다.",
      category: "PRAYER",
      schedule: "매주 수요일 저녁 8시",
      location: "본당 2층",
      requiresApproval: true,
      memberList: [],
      pendingMembers: [],
      myApplicationStatus: null,
      currentMembers: 3,
      maxMembers: 12,
      status: "open",
      leaderName: "김은혜",
      isLeader: true,
      isJoined: true,
      members: ["김은혜"],
      notices: [],
    });
    const update = jest
      .spyOn(groupService, "updateGroup")
      .mockResolvedValue({} as never);

    renderWithClient(<GroupNewModal />);

    await waitFor(() =>
      expect(screen.getByLabelText("소모임 이름").props.value).toBe(
        "수요 기도회",
      ),
    );
    expect(screen.getByLabelText("소모임 설명").props.value).toBe(
      "수요일 저녁에 함께 기도합니다.",
    );
    fireEvent.press(screen.getByTestId("group-new-next"));
    expect(screen.getByLabelText("소모임 최대인원").props.value).toBe("12");
    expect(screen.queryByDisplayValue("토요 산악회")).toBeNull();
    expect(screen.getByLabelText("모임 일정").props.value).toBe(
      "매주 수요일 저녁 8시",
    );
    expect(screen.getByLabelText("모임 장소").props.value).toBe("본당 2층");

    fireEvent.press(screen.getByText("저장하기"));
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith({
        groupId: "7",
        name: "수요 기도회",
        description: "수요일 저녁에 함께 기도합니다.",
        category: "PRAYER",
        maxMembers: 12,
        schedule: "매주 수요일 저녁 8시",
        location: "본당 2층",
        // 승인을 켜 둔 예전 모임도 저장하면 바로 가입으로 바뀐다
        requiresApproval: false,
      }),
    );
  });

  it("renders the prayer create modal with top padding matching horizontal screen inset", () => {
    renderWithClient(<PrayerNewModal />);

    expect(screen.getAllByText("기도제목 등록")).toHaveLength(1);
    expect(screen.getByText("어떤 기도인가요?")).toBeTruthy();
    expect(screen.getByLabelText("닫기")).toBeTruthy();
    expect(
      StyleSheet.flatten(screen.getByLabelText("닫기").props.style).marginLeft,
    ).toBeUndefined();
    expect(
      // 바텀 모달 위 여백 20 은 반투명 상단바(진행 막대 포함)가 안전 영역 없이 둔다.
      StyleSheet.flatten(screen.getByTestId("prayer-form-header").props.style),
    ).toMatchObject({ position: "absolute", paddingTop: theme.layout.screenX });
  });

  it("sends the anonymous choice when a prayer topic is registered (#304)", async () => {
    jest
      .spyOn(prayerService, "fetchPrayerCategories")
      .mockResolvedValue([
        { id: 3, categoryCode: "HEALTH", categoryName: "건강", orderNum: 1 },
      ]);
    const create = jest
      .spyOn(prayerService, "createPrayerTopicRequest")
      .mockResolvedValue(21);
    renderWithClient(<PrayerNewModal />);

    // 1단계: 큰 칸에서 분류를 고른다. 골라 두지 않아 고르기 전에는 넘어가지 않는다
    expect(await screen.findByText("건강")).toBeTruthy();
    fireEvent.press(screen.getByTestId("prayer-new-next"));
    expect(screen.getByText("1/3")).toBeTruthy();
    fireEvent.press(screen.getByTestId("prayer-form-category-3"));
    expect(
      screen.getByTestId("prayer-form-category-3").props.accessibilityState,
    ).toMatchObject({ selected: true });
    fireEvent.press(screen.getByTestId("prayer-new-next"));

    // 2단계: 제목·내용. 짧으면 넘어가지 않는다
    fireEvent.changeText(screen.getByLabelText("기도제목 제목"), "어머니 회복");
    fireEvent.press(screen.getByTestId("prayer-new-next"));
    expect(screen.getByText("기도 내용을 5자 이상 입력해주세요.")).toBeTruthy();
    // 글자 수 오류는 내용 칸 바로 아래에 보이고, 아래 버튼 위 문구로는 띄우지 않는다
    expect(screen.queryByTestId("prayer-form-screen-error")).toBeNull();
    fireEvent.changeText(
      screen.getByLabelText("기도 내용"),
      "수술이 잘 끝나기를 기도해 주세요",
    );
    fireEvent.press(screen.getByTestId("prayer-new-next"));

    // 3단계: 이름 표시 고르고 등록
    expect(screen.getByText("3/3")).toBeTruthy();
    expect(screen.getByText("이름 표시")).toBeTruthy();
    fireEvent.press(screen.getByTestId("prayer-form-visibility-anonymous"));
    fireEvent.press(screen.getByTestId("prayer-new"));

    await waitFor(() =>
      expect(create).toHaveBeenCalledWith({
        categoryId: 3,
        title: "어머니 회복",
        content: "수술이 잘 끝나기를 기도해 주세요",
        anonymous: true,
      }),
    );
    // 등록했다고 잠깐 알린 뒤 창을 닫는다. 그동안 다시 누를 수 없다
    expect(await screen.findByText("기도제목을 등록했어요")).toBeTruthy();
    expect(router.back).not.toHaveBeenCalled();
    expect(
      screen.getByTestId("prayer-new").props.accessibilityState,
    ).toMatchObject({ disabled: true });
    await waitFor(() => expect(router.back).toHaveBeenCalled(), {
      timeout: 2500,
    });
    expect(mockPreventRemove.enabled).toBe(false);
  });

  it("shows market errors where they can be seen: photo above the button, title under its field", async () => {
    renderWithClient(<MarketNewModal />);

    // 사진이 없으면 입력칸이 없으니 아래 버튼 바로 위에 알린다(폼 맨 아래면 버튼·키보드에 가린다)
    fireEvent.press(screen.getByTestId("market-new-next"));
    expect(screen.getByTestId("market-form-screen-error")).toHaveTextContent(
      "사진을 1장 이상 추가해주세요.",
    );

    // 사진을 넣고 제목이 짧으면 제목 칸 아래에 알리고, 버튼 위 문구는 사라진다
    jest
      .mocked(ImagePicker.requestMediaLibraryPermissionsAsync)
      .mockResolvedValue({ granted: true } as never);
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file://market.jpg" }],
    } as never);
    fireEvent.press(screen.getByLabelText("사진 추가"));
    await waitFor(() => expect(screen.getByText("사진 1/5")).toBeTruthy());
    expect(screen.queryByTestId("market-form-screen-error")).toBeNull();
    fireEvent.changeText(screen.getByLabelText("나눔 제목"), "짧");
    fireEvent.press(screen.getByTestId("market-new-next"));
    expect(screen.getByText("제목은 2~30자로 입력해주세요.")).toBeTruthy();
    expect(screen.queryByTestId("market-form-screen-error")).toBeNull();
    expect(screen.getByText("1/3")).toBeTruthy();

    // 제목을 고치면 오류가 사라지고 넘어간다
    fireEvent.changeText(screen.getByLabelText("나눔 제목"), "새 나눔");
    expect(screen.queryByText("제목은 2~30자로 입력해주세요.")).toBeNull();
    fireEvent.press(screen.getByTestId("market-new-next"));
    expect(screen.getByText("2/3")).toBeTruthy();
  });

  it("closes right away with × when nothing was entered", () => {
    renderWithClient(<GroupNewModal />);

    expect(mockPreventRemove.enabled).toBe(false);
    fireEvent.press(screen.getByLabelText("닫기"));
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("작성 중인 내용이 사라져요")).toBeNull();
  });

  it("warns before × throws away what was typed", () => {
    renderWithClient(<GroupNewModal />);

    fireEvent.changeText(screen.getByLabelText("소모임 이름"), "새 모임");
    expect(mockPreventRemove.enabled).toBe(true);
    fireEvent.press(screen.getByLabelText("닫기"));
    expect(screen.getByText("작성 중인 내용이 사라져요")).toBeTruthy();
    expect(router.back).not.toHaveBeenCalled();

    // 계속 쓰기: 창도 입력도 그대로
    fireEvent.press(screen.getByText("계속 쓰기"));
    expect(screen.getByLabelText("소모임 이름").props.value).toBe("새 모임");
    expect(router.back).not.toHaveBeenCalled();

    // 닫기: 막기를 푼 뒤 창을 닫는다
    fireEvent.press(screen.getByLabelText("닫기"));
    fireEvent.press(screen.getByText("닫기"));
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(mockPreventRemove.enabled).toBe(false);
  });

  it("goes back a step with ‹ and with the hardware back, keeping the input", () => {
    renderWithClient(<GroupNewModal />);

    fillGroupStep1();
    expect(screen.getByLabelText("뒤로")).toBeTruthy();
    expect(screen.queryByLabelText("닫기")).toBeNull();
    fireEvent.press(screen.getByLabelText("뒤로"));
    expect(screen.getByText("1/2")).toBeTruthy();
    expect(screen.getByLabelText("소모임 이름").props.value).toBe("새 소모임");

    // 2단계에서 안드로이드 뒤로·iOS 밀어 닫기는 창을 닫지 않고 이전 단계로
    fireEvent.press(screen.getByTestId("group-new-next"));
    expect(mockPreventRemove.enabled).toBe(true);
    attemptNativeBack("POP");
    expect(screen.getByText("1/2")).toBeTruthy();
    expect(navigation.dispatch).not.toHaveBeenCalled();

    // 첫 단계에서 또 누르면 닫기 전에 경고하고, 닫기를 고르면 원래 동작을 보낸다
    attemptNativeBack();
    expect(screen.getByText("작성 중인 내용이 사라져요")).toBeTruthy();
    fireEvent.press(screen.getByText("닫기"));
    expect(navigation.dispatch).toHaveBeenCalledWith({ type: "GO_BACK" });
  });

  it("supports size options in 4px increments and custom height prop on ModalFormTextInput", () => {
    renderWithClient(
      <>
        <ModalFormTextInput accessibilityLabel="sm-input" size="sm" />
        <ModalFormTextInput accessibilityLabel="md-input" size="md" />
        <ModalFormTextInput accessibilityLabel="lg-input" size="lg" />
        <ModalFormTextInput accessibilityLabel="custom-input" height={60} />
      </>,
    );

    expect(
      StyleSheet.flatten(screen.getByLabelText("sm-input").props.style),
    ).toMatchObject({ minHeight: 44 });
    expect(
      StyleSheet.flatten(screen.getByLabelText("md-input").props.style),
    ).toMatchObject({ minHeight: 48 });
    expect(
      StyleSheet.flatten(screen.getByLabelText("lg-input").props.style),
    ).toMatchObject({ minHeight: 52 });
    expect(
      StyleSheet.flatten(screen.getByLabelText("custom-input").props.style),
    ).toMatchObject({ minHeight: 60 });
  });

  it("renders confirm dialog at 320 max width with a stacked cancel text button", () => {
    renderWithClient(
      <ConfirmDialog
        visible
        title="작성을 그만둘까요?"
        message="입력한 내용은 저장되지 않습니다."
        confirmText="나가기"
        cancelText="취소"
        danger
        onCancel={jest.fn()}
        onConfirm={jest.fn()}
      />,
    );

    expect(screen.getByText("작성을 그만둘까요?")).toBeTruthy();
    expect(screen.getByText("나가기")).toBeTruthy();
    expect(screen.getByText("취소")).toBeTruthy();
    expect(
      StyleSheet.flatten(
        screen.getByTestId("confirm-dialog-panel").props.style,
      ),
    ).toMatchObject({
      maxWidth: 320,
      paddingHorizontal: 20,
      // 아래쪽 여백은 취소 글자 버튼(44)의 안쪽 공간이 함께 맡는다.
      paddingBottom: 12,
    });
  });
});
