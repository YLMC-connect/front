import type { GestureResponderEvent } from "react-native";
import {
  reportTouchEnd,
  reportTouchMove,
  subscribeTouchGaze,
} from "../touchGaze";

function touchAt(pageX: number, pageY: number) {
  return { nativeEvent: { pageX, pageY } } as GestureResponderEvent;
}

describe("touchGaze", () => {
  it("sends touch positions and the end of a touch to subscribers", () => {
    const listener = jest.fn();
    const unsubscribe = subscribeTouchGaze(listener);

    reportTouchMove(touchAt(10, 20));
    reportTouchEnd();

    expect(listener).toHaveBeenNthCalledWith(1, { type: "move", x: 10, y: 20 });
    expect(listener).toHaveBeenNthCalledWith(2, { type: "end" });
    unsubscribe();
  });

  it("stops sending after unsubscribe", () => {
    const listener = jest.fn();
    subscribeTouchGaze(listener)();

    reportTouchMove(touchAt(1, 2));
    reportTouchEnd();

    expect(listener).not.toHaveBeenCalled();
  });

  it("does not read the touch when nobody is listening", () => {
    const event = {
      get nativeEvent(): never {
        throw new Error("read without subscribers");
      },
    } as unknown as GestureResponderEvent;

    expect(() => reportTouchMove(event)).not.toThrow();
  });
});
