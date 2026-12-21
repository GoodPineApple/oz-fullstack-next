import "server-only";

/**
 * 포트(port) — services · middlewares가 바라는 모양만 적은 곳. 구현은 둘씩 :
 *   redis.ts    Redis Cloud(REDIS_URL이 있을 때) — 서버가 여럿이어도(Vercel은 요청마다 다른 인스턴스일 수 있음) 같은 값을 봄
 *   memory.ts   이 서버의 메모리(개발에서 REDIS_URL이 비었을 때 · 테스트) — 서버를 다시 켜면 비워짐
 * 고르는 곳은 container.ts 하나입니다. 키 앞말(APP_NAME)은 구현이 붙입니다.
 */

/** 세션 저장소 — 「세션 번호(sid) → 사람 번호」(DAY 60) */
export interface SessionStore {
  /** 로그인 — ttlSeconds 뒤 저절로 지워짐 */
  create(sid: string, userId: number, ttlSeconds: number): Promise<void>;
  /** 살아 있는 세션의 사람 번호 — 없거나 끝났으면 null */
  get(sid: string): Promise<number | null>;
  /** 로그아웃 — 같은 토큰도 바로 401 */
  remove(sid: string): Promise<void>;
}

/** 캐시 — 글 하나 · 글 목록(DAY 59 · 60). 값은 JSON으로 바꿀 수 있는 것만 */
export interface Cache {
  /** 없거나 끝났으면 null */
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  /** 여러 키를 한 번에 지움 — 쓰기 · 고치기 · 지우기 뒤 무효화 */
  del(...keys: string[]): Promise<void>;
}

/** 요청 수 세기 — 로그인 실패 · /api 전체의 요청 제한(DAY 57의 express-rate-limit 몫) */
export interface RateLimiter {
  /** 하나 더 세고 지금까지의 수 — 첫 요청 때 windowSeconds 뒤에 저절로 0이 됨 */
  hit(key: string, windowSeconds: number): Promise<number>;
  /** 지금까지의 수(세지 않음) */
  count(key: string): Promise<number>;
}
