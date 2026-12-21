/**
 * 받침에 맞는 조사 — 오류 문장을 「제목은」 · 「이미지 주소는」처럼 자연스럽게 만듭니다.
 *   josa("제목", "은", "는") → "제목은"
 *   josa("앨범", "을", "를") → "앨범을"
 * 한글로 끝나지 않으면 「은(는)」처럼 둘 다 적습니다.
 */
export function josa(word: string, withFinal: string, withoutFinal: string): string {
  const offset = word.charCodeAt(word.length - 1) - 0xac00;
  if (Number.isNaN(offset) || offset < 0 || offset > 11171) return `${word}${withFinal}(${withoutFinal})`;
  return word + (offset % 28 === 0 ? withoutFinal : withFinal);
}
