import { useNavigation, useRouter } from "expo-router";
import {
  type NavigationAction,
  usePreventRemove,
} from "expo-router/react-navigation";
import { useCallback, useEffect, useState } from "react";

/** 이전 화면으로 돌아가는 동작(안드로이드 뒤로·iOS 밀어 닫기·router.back). */
const BACK_ACTIONS = new Set(["GO_BACK", "POP"]);

/** 저장 중에 닫으려 할 때의 안내. */
export const SAVING_MESSAGE =
  "저장하고 있어요. 끝날 때까지 잠시만 기다려주세요.";

export type StepForm = {
  /** 0부터 센 지금 단계. */
  step: number;
  total: number;
  isFirst: boolean;
  isLast: boolean;
  /** 다음 단계로. 검증은 화면이 먼저 한다. */
  next: () => void;
  /** 이전 단계로(2단계부터 상단 ‹ 뒤로). */
  back: () => void;
  /** 첫 단계 상단 ×. 입력이 있으면 닫기 확인 창을 먼저 띄운다. */
  requestClose: () => void;
  /** 등록·수정이 끝나 창을 떠날 때. 닫기 확인 없이 `run` 을 실행한다. */
  leave: (run: () => void) => void;
  /** 저장 중에 닫으려고 했다. 화면은 `SAVING_MESSAGE` 로 기다려 달라고 안내한다. */
  waitingToFinish: boolean;
  closeConfirm: {
    visible: boolean;
    onCancel: () => void;
    onConfirm: () => void;
  };
};

/**
 * 단계형 글쓰기 창(나눔 등록·소모임 개설·기도제목 등록)의 공통 동작.
 * - 첫 단계 상단은 ×, 2단계부터는 ‹ 뒤로(이전 단계).
 * - 2단계부터 안드로이드 뒤로·iOS 밀어 닫기는 창을 닫지 않고 이전 단계로 간다.
 * - 첫 단계에서 창이 닫히려 할 때(×·뒤로·밀어 닫기) 입력이 있으면 확인 창을 먼저 띄운다.
 */
export function useStepForm({
  total,
  isDirty,
  busy = false,
  onStepChange,
}: {
  total: number;
  isDirty: boolean;
  /** 저장 요청을 보내는 중. 닫아도 저장은 되므로 끝날 때까지 뒤로·닫기를 막는다. */
  busy?: boolean;
  /** 단계가 바뀔 때(앞·뒤 모두). 화면의 오류 문구를 지울 때 쓴다. */
  onStepChange?: () => void;
}): StepForm {
  const router = useRouter();
  const navigation = useNavigation();
  const [step, setStep] = useState(0);
  const [confirmVisible, setConfirmVisible] = useState(false);
  // 확인 창을 띄운 원래 동작(뒤로·밀어 닫기). 없으면 × 로 연 것이다.
  const [pendingAction, setPendingAction] = useState<NavigationAction | null>(
    null,
  );
  const [leaveTask, setLeaveTask] = useState<{ run: () => void } | null>(null);

  const [closeBlocked, setCloseBlocked] = useState(false);
  if (!busy && closeBlocked) setCloseBlocked(false);

  const moveTo = (target: number) => {
    setStep(Math.max(0, Math.min(total - 1, target)));
    onStepChange?.();
  };

  usePreventRemove(!leaveTask && (busy || step > 0 || isDirty), ({ data }) => {
    if (busy) {
      setCloseBlocked(true);
      return;
    }
    if (step > 0 && BACK_ACTIONS.has(data.action.type)) {
      moveTo(step - 1);
      return;
    }
    if (!isDirty) {
      navigation.dispatch(data.action);
      return;
    }
    setPendingAction(data.action);
    setConfirmVisible(true);
  });

  // 막기를 푼 렌더 다음에 떠나야 usePreventRemove 가 다시 붙잡지 않는다.
  useEffect(() => {
    leaveTask?.run();
  }, [leaveTask]);

  const leave = useCallback((run: () => void) => setLeaveTask({ run }), []);

  const requestClose = () => {
    if (busy) {
      setCloseBlocked(true);
      return;
    }
    if (isDirty) {
      setPendingAction(null);
      setConfirmVisible(true);
      return;
    }
    router.back();
  };

  return {
    step,
    total,
    isFirst: step === 0,
    isLast: step === total - 1,
    next: () => moveTo(step + 1),
    back: () => {
      if (busy) setCloseBlocked(true);
      else moveTo(step - 1);
    },
    requestClose,
    leave,
    waitingToFinish: closeBlocked,
    closeConfirm: {
      visible: confirmVisible,
      onCancel: () => {
        setConfirmVisible(false);
        setPendingAction(null);
      },
      onConfirm: () => {
        setConfirmVisible(false);
        const action = pendingAction;
        setPendingAction(null);
        // 원래 동작을 다시 보내면 이 화면의 막기는 건너뛴다(react-navigation).
        if (action) navigation.dispatch(action);
        else leave(() => router.back());
      },
    },
  };
}
