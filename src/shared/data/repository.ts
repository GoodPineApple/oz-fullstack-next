/**
 * 화면의 데이터 조회부 계약 — 구현(src/api/http)은 이 모양을 따릅니다. 서버 쪽 계약은 src/server/repositories/contracts.ts.
 * 이름은 JSONPlaceholder 주소와 같은 뜻입니다.
 *
 *   list({ userId })    GET     /api/posts?userId=…
 *   get(id)             GET     /api/posts/:id
 *   create(input)       POST    /api/posts
 *   update(id, patch)   PATCH   /api/posts/:id
 *   remove(id)          DELETE  /api/posts/:id
 */

export interface Identified {
  id: number;
}

/** 필터가 없는 데이터(예 : 사람 목록) */
export type NoFilter = Record<string, never>;

/** 읽기만 하는 데이터 */
export interface ReadRepository<T extends Identified, F extends object = NoFilter> {
  /** filter의 필드 값이 모두 같은 것만(예 : { postId }) — 차례는 데이터마다 정한 order */
  list(filter?: F): Promise<T[]>;
  /** 없으면 null */
  get(id: number): Promise<T | null>;
}

/** 읽고 쓰는 데이터 */
export interface Repository<T extends Identified, Input, F extends object = NoFilter> extends ReadRepository<T, F> {
  create(input: Input): Promise<T>;
  /** 들어온 필드만 고침 */
  update(id: number, patch: Partial<Input>): Promise<T>;
  remove(id: number): Promise<void>;
}

/** filter의 필드가 모두 같은지 — store가 새로 만든 항목을 넣을 목록을 고를 때 · 서버의 memory 저장소가 씁니다 */
export function matchesFilter(item: object, filter: object | undefined): boolean {
  if (!filter) return true;
  const row = item as Record<string, unknown>;
  return Object.entries(filter).every(([key, value]) => value === undefined || row[key] === value);
}
