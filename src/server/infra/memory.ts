import "server-only";
import type { Cache, RateLimiter, SessionStore } from "./ports";

/**
 * 포트의 memory 구현 — 이 서버 프로세스의 Map 하나(MemoryKeyValue)를 Redis처럼 나눠 씁니다.
 * 개발에서 REDIS_URL이 비었을 때와 테스트에서 씁니다. 서버를 다시 켜면 비워지고(모두 로그아웃),
 * 서버가 둘 이상이면 서로 다른 Map을 봅니다 — 그래서 운영에서는 Redis가 꼭 있어야 합니다(DAY 60).
 */
export interface MemoryKeyValue {
  readonly entries: Map<string, { value: string; expiresAt: number }>;
  /** 지금(ms) — 테스트가 시간을 앞으로 보낼 수 있게 */
  readonly now: () => number;
}

export function createMemoryKeyValue(now: () => number = Date.now): MemoryKeyValue {
  return { entries: new Map(), now };
}

/** 끝난 값은 읽을 때 지움(Redis의 TTL처럼) */
function read(kv: MemoryKeyValue, key: string): string | null {
  const entry = kv.entries.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= kv.now()) {
    kv.entries.delete(key);
    return null;
  }
  return entry.value;
}

function write(kv: MemoryKeyValue, key: string, value: string, ttlSeconds: number) {
  kv.entries.set(key, { value, expiresAt: kv.now() + ttlSeconds * 1000 });
}

export function createMemorySessionStore(kv: MemoryKeyValue, prefix: string): SessionStore {
  const key = (sid: string) => `${prefix}:session:${sid}`;
  return {
    async create(sid, userId, ttlSeconds) {
      write(kv, key(sid), String(userId), ttlSeconds);
    },
    async get(sid) {
      const value = read(kv, key(sid));
      return value === null ? null : Number(value);
    },
    async remove(sid) {
      kv.entries.delete(key(sid));
    },
  };
}

export function createMemoryCache(kv: MemoryKeyValue, prefix: string): Cache {
  // JSON 글자로 두고 꺼낼 때마다 새 객체 — 받은 쪽이 고쳐도 캐시의 값은 그대로(Redis와 같음)
  return {
    async get<T>(key: string) {
      const text = read(kv, `${prefix}:cache:${key}`);
      return text === null ? null : (JSON.parse(text) as T);
    },
    async set(key, value, ttlSeconds) {
      write(kv, `${prefix}:cache:${key}`, JSON.stringify(value), ttlSeconds);
    },
    async del(...keys) {
      for (const key of keys) kv.entries.delete(`${prefix}:cache:${key}`);
    },
  };
}

/** 캐시 끔 — CACHE_TTL_SECONDS=0일 때. 늘 「없음」이라 services는 매번 저장소에서 읽음 */
export function createNoCache(): Cache {
  return {
    async get() {
      return null;
    },
    async set() {},
    async del() {},
  };
}

export function createMemoryRateLimiter(kv: MemoryKeyValue, prefix: string): RateLimiter {
  const full = (key: string) => `${prefix}:rate:${key}`;
  return {
    async hit(key, windowSeconds) {
      const count = Number(read(kv, full(key)) ?? 0) + 1;
      // 창(window)의 끝은 처음 센 때 정함 — Redis의 INCR + 처음에만 EXPIRE와 같음
      const expiresAt = kv.entries.get(full(key))?.expiresAt;
      const left = count === 1 || expiresAt === undefined ? windowSeconds : (expiresAt - kv.now()) / 1000;
      write(kv, full(key), String(count), left);
      return count;
    },
    async count(key) {
      return Number(read(kv, full(key)) ?? 0);
    },
  };
}
