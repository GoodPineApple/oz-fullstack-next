import "server-only";
import { createClient } from "redis";
import type { Logger } from "../lib/logger";
import type { Cache, RateLimiter, SessionStore } from "./ports";

/**
 * Redis 연결과 포트의 redis 구현(DAY 59 · 60) — REDIS_URL이 있을 때 container.ts가 고릅니다.
 *
 * 연결은 이 프로세스에 하나(globalThis) — 개발 서버는 파일을 고칠 때마다 모듈을 다시 읽으므로
 * 모듈 변수에 두면 연결이 쌓입니다. Vercel에서는 인스턴스마다 하나씩 생기고, 쉬는 인스턴스가 정리될 때 함께 닫힙니다.
 */
function makeClient(url: string) {
  return createClient({ url });
}
export type RedisClient = ReturnType<typeof makeClient>;

const globalForRedis = globalThis as unknown as { ozRedis?: { url: string; client: RedisClient; ready: Promise<RedisClient> } };

/** 연결 하나 — 처음 부를 때 연결하고, 다음부터는 같은 연결 */
export function connectRedis(url: string, logger: Logger): Promise<RedisClient> {
  const existing = globalForRedis.ozRedis;
  if (existing && existing.url === url) return existing.ready;

  const client = makeClient(url);
  // 연결이 끊기면 redis가 다시 잇습니다 — 그동안의 오류를 로그로(이 이벤트가 없으면 프로세스가 멈춤)
  client.on("error", (error) => logger.error("Redis 연결 오류", error));
  const ready = client.connect().then(() => client);
  globalForRedis.ozRedis = { url, client, ready };
  // 처음 연결이 실패하면 다음 요청 때 다시 시도
  ready.catch(() => {
    if (globalForRedis.ozRedis?.client === client) delete globalForRedis.ozRedis;
  });
  return ready;
}

/** 끊기 — 테스트 · 스크립트가 끝날 때 */
export async function closeRedis(): Promise<void> {
  const existing = globalForRedis.ozRedis;
  delete globalForRedis.ozRedis;
  if (existing) await existing.client.close().catch(() => {});
}

type GetClient = () => Promise<RedisClient>;

export function createRedisSessionStore(getClient: GetClient, prefix: string): SessionStore {
  const key = (sid: string) => `${prefix}:session:${sid}`;
  return {
    async create(sid, userId, ttlSeconds) {
      // SET 키 값 EX 초 — DAY 60과 같은 모양
      await (await getClient()).set(key(sid), String(userId), { expiration: { type: "EX", value: ttlSeconds } });
    },
    async get(sid) {
      const value = await (await getClient()).get(key(sid));
      return value === null ? null : Number(value);
    },
    async remove(sid) {
      await (await getClient()).del(key(sid));
    },
  };
}

export function createRedisCache(getClient: GetClient, prefix: string): Cache {
  return {
    async get<T>(key: string) {
      const text = await (await getClient()).get(`${prefix}:cache:${key}`);
      return text === null ? null : (JSON.parse(text) as T);
    },
    async set(key, value, ttlSeconds) {
      await (await getClient()).set(`${prefix}:cache:${key}`, JSON.stringify(value), { expiration: { type: "EX", value: ttlSeconds } });
    },
    async del(...keys) {
      if (keys.length === 0) return;
      await (await getClient()).del(keys.map((key) => `${prefix}:cache:${key}`));
    },
  };
}

export function createRedisRateLimiter(getClient: GetClient, prefix: string): RateLimiter {
  return {
    async hit(key, windowSeconds) {
      const client = await getClient();
      const full = `${prefix}:rate:${key}`;
      // INCR은 없으면 0에서 1로 — 처음 센 때만 EXPIRE를 걸어 창(window)의 끝을 정함
      const count = await client.incr(full);
      if (count === 1) await client.expire(full, windowSeconds);
      return count;
    },
    async count(key) {
      const value = await (await getClient()).get(`${prefix}:rate:${key}`);
      return value === null ? 0 : Number(value);
    },
  };
}
