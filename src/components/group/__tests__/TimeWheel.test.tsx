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

  it("waits for momentum when the drag ends with a flick", () => {
    const onChange = jest.fn();
    render(
      <TimeWheel
        value={{ hour: 14, minute: 0 }}
        onChange={onChange}
        testID="wheel"
      />,
    );

    // 튕겨서 놓으면 끌기 끝에서는 정하지 않고, 관성이 멈춘 자리로 정한다
    fireEvent(screen.getByTestId("wheel-hour"), "scrollEndDrag", {
      nativeEvent: {
        contentOffset: { x: 0, y: ITEM_HEIGHT * 2 },
        velocity: { x: 0, y: 1.8 },
      },
    });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent(screen.getByTestId("wheel-hour"), "momentumScrollEnd", {
      nativeEvent: { contentOffset: { x: 0, y: ITEM_HEIGHT * 6 } },
    });
    expect(onChange).toHaveBeenLastCalledWith({ hour: 19, minute: 0 });
  });
});
