const dateFormat = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short" });

/** ISO 날짜 글자 → 「2026. 11. 28. 오후 6:00」 */
export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

/** 긴 글 → 한 줄 요약(줄바꿈을 빈칸으로, max자 넘으면 …) — 검색 결과 · 공유 미리보기의 설명(generateMetadata) */
export function summarize(text: string, max = 120): string {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
}
