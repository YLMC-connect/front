import { useEffect, useState } from "react";

/** 알림(Toast)이 보이는 시간. */
const MESSAGE_MS = 2400;

/** 잠깐 보이고 스스로 사라지는 알림 문구. 새로 띄우면 시간을 다시 센다. */
export function useTimedMessage() {
  const [shown, setShown] = useState<{ text: string }>();
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(undefined), MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [shown]);
  return [shown?.text, (text: string) => setShown({ text })] as const;
}
