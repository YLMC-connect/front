import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { theme } from "../../../constants/theme";
import { PeriodStepper } from "../period-stepper";

describe("PeriodStepper", () => {
  it("groups round bordered arrows around the label and moves both ways", () => {
    const onPrev = jest.fn();
    const onNext = jest.fn();
    render(
      <PeriodStepper
        label="2026년 12월"
        onPrev={onPrev}
        onNext={onNext}
        prevLabel="이전 달"
        nextLabel="다음 달"
        prevTestID="prev"
        nextTestID="next"
      />,
    );

    expect(screen.getByText("2026년 12월")).toBeTruthy();
    expect(
      StyleSheet.flatten(screen.getByTestId("prev").props.style),
    ).toMatchObject({
      width: theme.layout.touchTarget,
      borderRadius: theme.radius.full,
      borderWidth: 1,
    });
    fireEvent.press(screen.getByLabelText("이전 달"));
    fireEvent.press(screen.getByLabelText("다음 달"));
    expect(onPrev).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("dims and blocks an arrow with nowhere to go", () => {
    const onNext = jest.fn();
    render(
      <PeriodStepper
        label="12월 3일"
        onPrev={jest.fn()}
        onNext={onNext}
        nextDisabled
        prevLabel="이전 날짜"
        nextLabel="다음 날짜"
        nextTestID="next"
      />,
    );

    const next = screen.getByTestId("next");
    expect(next.props.accessibilityState).toMatchObject({ disabled: true });
    expect(StyleSheet.flatten(next.props.style)).toMatchObject({
      opacity: theme.opacity.disabled,
    });
    fireEvent.press(next);
    expect(onNext).not.toHaveBeenCalled();
  });
});
