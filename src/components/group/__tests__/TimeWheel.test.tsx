import { fireEvent, render, screen } from "@testing-library/react-native";

import { TimeWheel } from "../TimeWheel";

const ITEM_HEIGHT = 44;

describe("TimeWheel", () => {
  it("settles on the centered item when a drag ends without momentum", () => {
    const onChange = jest.fn();
    render(
      <TimeWheel
        value={{ hour: 14, minute: 0 }}
        onChange={onChange}
        testID="wheel"
      />,
    );

    // 시 칸을 천천히 끌어 5시(4번째 칸)에 놓는다. 관성 이벤트 없이 끌기만 끝난다
    fireEvent(screen.getByTestId("wheel-hour"), "scrollEndDrag", {
      nativeEvent: { contentOffset: { x: 0, y: ITEM_HEIGHT * 4 } },
    });
    expect(onChange).toHaveBeenLastCalledWith({ hour: 17, minute: 0 });
  });
});
