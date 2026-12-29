import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { theme } from "../../../constants/theme";
import { ShareCard, ShareList } from "../share-card";

describe("ShareCard", () => {
  it("renders category, title, meta and comment count in spec layout", () => {
    const onPress = jest.fn();
    render(
      <ShareCard
        title="원목 책상 나눔해요"
        category="가구"
        meta="김민수 · 3분 전"
        comments={4}
        onPress={onPress}
        testID="card"
      />,
    );

    expect(screen.getByText("가구")).toBeTruthy();
    expect(screen.getByText("원목 책상 나눔해요")).toBeTruthy();
    expect(screen.getByText("김민수 · 3분 전")).toBeTruthy();
    expect(screen.getByLabelText("댓글 4개")).toBeTruthy();
    expect(
      StyleSheet.flatten(screen.getByText("가구").props.style),
    ).toMatchObject({ fontSize: 13, color: theme.colors.primaryStrong });
    expect(
      StyleSheet.flatten(screen.getByTestId("card").props.style),
    ).toMatchObject({
      paddingVertical: 14,
      paddingHorizontal: 16,
      gap: 14,
      backgroundColor: theme.colors.surface,
    });
    expect(
      StyleSheet.flatten(screen.getByTestId("card-photo").props.style),
    ).toMatchObject({ width: 88, height: 88, borderRadius: 10 });

    fireEvent.press(screen.getByTestId("card"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("shows a gift placeholder without a photo and hides 1/N for one photo", () => {
    render(<ShareCard title="의자" photoCount={1} testID="card" />);

    expect(screen.getByTestId("card-placeholder")).toBeTruthy();
    expect(screen.queryByText("1/1")).toBeNull();
    expect(screen.queryByTestId("card-comments")).toBeNull();
  });

  it("shows 1/N on the photo when there are two or more photos", () => {
    render(<ShareCard title="의자" photo="file:///a.jpg" photoCount={3} />);

    expect(screen.getByText("1/3")).toBeTruthy();
  });

  it("예약중은 사진 아래 파란 띠로 보인다", () => {
    render(<ShareCard title="의자" state="reserved" testID="card" />);

    expect(screen.getByText("예약중")).toBeTruthy();
    const strip = StyleSheet.flatten(
      screen.getByTestId("card-reserved").props.style,
    );
    expect(strip).toMatchObject({
      bottom: 0,
      backgroundColor: theme.colors.primary,
    });
    // 사진이 보이게 위쪽은 덮지 않는다
    expect(strip.top).toBeUndefined();
    expect(screen.queryByText("나눔완료")).toBeNull();
  });

  it("shows no state badge while still sharing", () => {
    render(<ShareCard title="의자" testID="card" />);

    expect(screen.queryByTestId("card-open")).toBeNull();
    expect(screen.queryByText("예약중")).toBeNull();
    expect(screen.queryByText("나눔완료")).toBeNull();
  });

  it("나눔완료는 사진 전체를 어둡게 덮고 글자를 회색으로 보인다", () => {
    render(
      <ShareCard title="의자" category="가구" state="done" testID="card" />,
    );

    expect(screen.getByText("나눔완료")).toBeTruthy();
    expect(
      StyleSheet.flatten(screen.getByTestId("card-done").props.style),
    ).toMatchObject({
      top: 0,
      bottom: 0,
      backgroundColor: theme.colors.photoBadge,
    });
    for (const text of ["의자", "가구"]) {
      expect(
        StyleSheet.flatten(screen.getByText(text).props.style),
      ).toMatchObject({ color: theme.colors.textMuted });
    }
  });
});

describe("ShareList", () => {
  it("stacks rows on a white panel with dividers only between rows", () => {
    render(
      <ShareList testID="list">
        <ShareCard title="하나" />
        <ShareCard title="둘" />
        <ShareCard title="셋" />
      </ShareList>,
    );

    expect(
      StyleSheet.flatten(screen.getByTestId("list").props.style),
    ).toMatchObject({
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
    });
    const dividers = screen.getAllByTestId("list-divider");
    expect(dividers).toHaveLength(2);
    expect(StyleSheet.flatten(dividers[0].props.style)).toMatchObject({
      height: 1,
      backgroundColor: theme.colors.surfaceSubtle,
    });
  });
});
