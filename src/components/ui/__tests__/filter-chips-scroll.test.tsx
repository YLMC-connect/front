import { fireEvent, render } from "@testing-library/react-native";
import { ScrollView } from "react-native";
import { theme } from "../../../constants/theme";
import { FilterChips, scrollOffsetToReveal } from "../filter-chips";

const PAD = theme.layout.screenX;

describe("scrollOffsetToReveal", () => {
  it("이미 보이는 칩이면 움직이지 않는다", () => {
    expect(scrollOffsetToReveal({ x: 0, width: 60 }, 300, 0)).toBeNull();
  });

  it("오른쪽 밖 칩은 오른쪽 여백까지 보이게 민다", () => {
    // 칩 오른쪽 끝 = PAD + 500 + 60, 여백까지 보이려면 그 + PAD - 화면폭
    expect(scrollOffsetToReveal({ x: 500, width: 60 }, 300, 0)).toBe(
      PAD + 560 + PAD - 300,
    );
  });

  it("왼쪽 밖 칩은 앞 여백까지 보이게 당긴다", () => {
    expect(scrollOffsetToReveal({ x: 100, width: 60 }, 300, 400)).toBe(100);
    expect(scrollOffsetToReveal({ x: 0, width: 60 }, 300, 400)).toBe(0);
  });
});

describe("FilterChips 자동 스크롤", () => {
  const items = Array.from({ length: 10 }, (_, i) => ({
    key: String(i + 1),
    label: `${i + 1}주차`,
  }));

  function layoutAll(screen: ReturnType<typeof render>) {
    fireEvent(screen.getByTestId("week-scroll"), "layout", {
      nativeEvent: { layout: { height: 44, width: 300, x: 0, y: 0 } },
    });
    items.forEach((item, i) => {
      fireEvent(screen.getByTestId(`week-${item.key}`), "layout", {
        nativeEvent: { layout: { height: 32, width: 60, x: i * 68, y: 0 } },
      });
    });
  }

  it("처음 열 때 화면 밖에 있는 선택 칩까지 바로 스크롤한다", () => {
    const scrollTo = jest
      .spyOn(ScrollView.prototype, "scrollTo")
      .mockImplementation(() => {});
    const screen = render(
      <FilterChips
        items={items}
        active="9"
        onChange={jest.fn()}
        testIDPrefix="week"
      />,
    );
    layoutAll(screen);

    // 9주차: x = 8 * 68 = 544
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenCalledWith({
      x: PAD + 544 + 60 + PAD - 300,
      animated: false,
    });
    scrollTo.mockRestore();
  });

  it("첫 칩이 선택돼 있으면 스크롤하지 않는다", () => {
    const scrollTo = jest
      .spyOn(ScrollView.prototype, "scrollTo")
      .mockImplementation(() => {});
    const screen = render(
      <FilterChips
        items={items}
        active="1"
        onChange={jest.fn()}
        testIDPrefix="week"
      />,
    );
    layoutAll(screen);

    expect(scrollTo).not.toHaveBeenCalled();
    scrollTo.mockRestore();
  });
});
