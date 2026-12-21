/** 목록 차례를 정하는 함수 — Array.prototype.sort에 그대로 넣습니다 */
export type Comparator<T> = (a: T, b: T) => number;

interface Dated {
  id: number;
  createdAt: string; // ISO 날짜 글자 — 글자 차례가 곧 시간 차례
}

/** 새것이 앞 — 같은 때(DB의 TIMESTAMP는 초까지)면 번호가 큰 것이 앞(db의 ORDER BY created_at DESC, id DESC와 같음) */
export const newestFirst: Comparator<Dated> = (a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id;
/** 먼저 만든 것이 앞 — 같은 때면 번호가 작은 것이 앞 */
export const oldestFirst: Comparator<Dated> = (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id;

/** 글자 필드의 가나다 차례 — byText("name") */
export function byText<K extends string>(key: K): Comparator<Record<K, string>> {
  return (a, b) => a[key].localeCompare(b[key], "ko");
}
