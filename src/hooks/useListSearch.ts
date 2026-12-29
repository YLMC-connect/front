import { useEffect, useState } from "react";

/** 입력을 멈춘 뒤 이만큼 지나면 검색한다(글자마다 서버에 묻지 않는다). */
export const SEARCH_DELAY_MS = 300;

/**
 * 목록 화면의 검색 상태. `text` 는 입력칸 글자, `keyword` 는 실제로 찾는 말이다.
 * 검색을 닫거나 입력을 비우면 기다리지 않고 바로 원래 목록으로 돌아간다.
 */
export function useListSearch() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [settled, setSettled] = useState("");
  const trimmed = text.trim();

  useEffect(() => {
    const timer = setTimeout(() => setSettled(trimmed), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [trimmed]);

  const close = () => {
    setOpen(false);
    setText("");
    setSettled("");
  };

  return {
    open,
    text,
    setText,
    keyword: open && trimmed && settled ? settled : undefined,
    show: () => setOpen(true),
    close,
  };
}
