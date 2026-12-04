/** Common two-syllable Korean surnames. */
const COMPOUND_SURNAMES = [
  "남궁",
  "독고",
  "동방",
  "사공",
  "서문",
  "선우",
  "제갈",
  "황보",
] as const;

/**
 * Returns the given name (이름) without the family name (성).
 * e.g. 이민구 → 민구, 김은혜 → 은혜, 남궁민수 → 민수
 */
export function getGivenName(fullName: string): string {
  const name = fullName.trim();
  if (!name) return "";
  if (name.length === 1) return name;

  for (const surname of COMPOUND_SURNAMES) {
    if (name.startsWith(surname) && name.length > surname.length) {
      return name.slice(surname.length);
    }
  }

  return name.slice(1);
}

export function getGivenNameInitial(fullName: string): string {
  const given = getGivenName(fullName);
  return given.slice(0, 1) || "?";
}

/**
 * 이름 뒤에 붙일 조사 '(으)로'. 받침이 없거나 ㄹ 받침이면 '로', 다른 받침이면 '으로'.
 * 마지막 글자가 한글이 아니면(예: 홍길동B) 받침을 알 수 없어 '(으)로'.
 */
export function directionalParticle(word: string): string {
  const last = word.trim().slice(-1);
  const code = last.charCodeAt(0) - 0xac00;
  if (!last || code < 0 || code > 11171) return "(으)로";
  const jong = code % 28;
  return jong === 0 || jong === 8 ? "로" : "으로";
}
