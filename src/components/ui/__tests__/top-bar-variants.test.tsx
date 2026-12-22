import { fireEvent, render, screen } from "@testing-library/react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { theme } from "../../../constants/theme";
import { TopBar } from "../navigation";
import { ScreenHeader } from "../screen-header";

describe("TopBar variants", () => {
  beforeEach(() => {
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it("shows a 44pt close button named 닫기 instead of back", () => {
    const onBack = jest.fn();
    render(
      <TopBar title="나눔 등록" close onBack={onBack} testID="modal-header" />,
    );

    expect(screen.queryByLabelText("뒤로")).toBeNull();
    const close = screen.getByLabelText("닫기");
    expect(StyleSheet.flatten(close.props.style)).toMatchObject({
      width: theme.layout.touchTarget,
      height: theme.layout.touchTarget,
    });
    expect(
      StyleSheet.flatten(screen.getByTestId("modal-header-title").props.style),
    ).toMatchObject({ position: "absolute", alignItems: "center" });

    fireEvent.press(close);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["/group/1", true],
    ["https://evil.example", false],
    ["//evil.example", false],
    ["/\\evil.example", false],
    ["evil://open", false],
  ])("뒤로 갈 주소 %s 는 앱 안 주소일 때만 쓴다", (returnUrl, allowed) => {
    const replace = jest.fn();
    const back = jest.fn();
    jest.mocked(useRouter).mockReturnValue({ replace, back } as never);
    jest.mocked(useLocalSearchParams).mockReturnValue({ returnUrl });
    render(<TopBar title="상세" back />);

    fireEvent.press(screen.getByLabelText("뒤로"));
    expect(replace).toHaveBeenCalledTimes(allowed ? 1 : 0);
    expect(back).toHaveBeenCalledTimes(allowed ? 0 : 1);
  });

  it("draws white text over a dark gradient on photos", () => {
    render(<TopBar title="나눔 상세" back overPhoto testID="photo-header" />);

    expect(screen.getByTestId("photo-header-gradient")).toBeTruthy();
    expect(
      StyleSheet.flatten(screen.getByText("나눔 상세").props.style),
    ).toMatchObject({ color: theme.colors.onPrimary });
    expect(
      StyleSheet.flatten(screen.getByText("뒤로").props.style),
    ).toMatchObject({ color: theme.colors.onPrimary });
  });

  it("keeps the plain bar free of the photo gradient", () => {
    render(<TopBar title="나눔 상세" back testID="plain-header" />);

    expect(screen.queryByTestId("plain-header-gradient")).toBeNull();
  });
});

describe("header bottom edge", () => {
  // 머리글·상단바 아래에는 그라데이션을 두지 않는다(유리 면만).
  it("draws no gradient under ScreenHeader or TopBar", () => {
    render(
      <>
        <ScreenHeader title="나눔" testID="root-header" />
        <TopBar title="마이페이지" back testID="bar" />
      </>,
    );

    expect(screen.queryByTestId("root-header-fade")).toBeNull();
    expect(screen.queryByTestId("bar-fade")).toBeNull();
  });
});
