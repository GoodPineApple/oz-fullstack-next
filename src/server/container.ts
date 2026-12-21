import "server-only";
import { randomBytes } from "node:crypto";
import { SESSION_COOKIE } from "@/shared/config/app";
import { missingKeyNames, type ServerEnv } from "./config/env";
import { serverEnv } from "./config/currentEnv";
import { createControllers, type Controllers } from "./controllers";
import { seedMemoryDatabase } from "./db/seed/memory";
import { connectDatabase } from "./infra/database";
import {
  createMemoryCache,
  createMemoryKeyValue,
  createMemoryRateLimiter,
  createMemorySessionStore,
  createNoCache,
  type MemoryKeyValue,
} from "./infra/memory";
import { connectRedis, createRedisCache, createRedisRateLimiter, createRedisSessionStore } from "./infra/redis";
import { createSessionCookie } from "./lib/cookies";
import { createLogger, type Logger } from "./lib/logger";
import { createTokenSigner } from "./lib/token";
import { createRateLimits, type RateLimits } from "./middlewares/rateLimit";
import { createRequireAuth } from "./middlewares/requireAuth";
import { createMemoryRepositories, type MemoryDatabase } from "./repositories/memory";
import { createSequelizeRepositories } from "./repositories/sequelize";
import { createServices, type Services } from "./services";

/**
 * 조립 한 곳 — 환경 변수의 모드를 보고 구현을 골라 넣습니다. 다른 파일은 구현을 고르지 않습니다.
 *
 *   저장소       DB 묶음이 있으면 sequelize(MySQL), 없으면 memory(예시 데이터)
 *   세션 · 캐시 · 요청 제한   REDIS_URL이 있으면 Redis, 없으면 memory(CACHE_TTL_SECONDS=0이면 캐시 끔)
 *   토큰 서명    JWT_SECRET — 없으면(개발) 켤 때마다 새 임시 값
 *   쿠키         운영에서만 Secure
 *
 *   repositories → services → controllers(+ requireAuth · 요청 제한)
 *
 * 테스트도 같은 조립을 씁니다 : createContainer(readServerEnv({}, "test"), { logger: createLogger("silent") })
 */
export interface Container {
  env: ServerEnv;
  logger: Logger;
  services: Services;
  controllers: Controllers;
  rateLimits: RateLimits;
}

export interface ContainerOptions {
  logger?: Logger;
  /** memory 모드의 표 — 없으면 예시 데이터로 새로 */
  memoryDatabase?: MemoryDatabase;
  /** memory 구현의 세션 · 캐시 · 요청 제한 — 없으면 새로 */
  memoryKeyValue?: MemoryKeyValue;
}

export function createContainer(env: ServerEnv, options: ContainerOptions = {}): Container {
  // 운영인데 키가 비었으면 조립하지 않음 — memory 모드 · 임시 비밀값으로 운영하지 않게(handle의 준비 확인이 먼저 503)
  if (!env.ready) throw new Error(`환경 변수가 비어 조립하지 않습니다: ${missingKeyNames(env).join(", ")}`);
  const logger = options.logger ?? createLogger(env.production ? "json" : "pretty");

  const repositories = env.database
    ? createSequelizeRepositories(connectDatabase(env.database, logger))
    : createMemoryRepositories(options.memoryDatabase ?? seedMemoryDatabase());

  const redisUrl = env.redisUrl;
  const getRedis = redisUrl ? () => connectRedis(redisUrl, logger) : null;
  const kv = options.memoryKeyValue ?? createMemoryKeyValue();
  const sessions = getRedis ? createRedisSessionStore(getRedis, env.appName) : createMemorySessionStore(kv, env.appName);
  const limiter = getRedis ? createRedisRateLimiter(getRedis, env.appName) : createMemoryRateLimiter(kv, env.appName);
  const cache =
    env.cacheTtlSeconds === 0
      ? createNoCache()
      : getRedis
        ? createRedisCache(getRedis, env.appName)
        : createMemoryCache(kv, env.appName);

  const tokens = createTokenSigner(env.jwtSecret ?? temporarySecret(), env.sessionTtlSeconds);
  const cookie = createSessionCookie({ name: SESSION_COOKIE, ttlSeconds: env.sessionTtlSeconds, secure: env.production });

  const services = createServices({
    repositories,
    sessions,
    cache,
    tokens,
    sessionTtlSeconds: env.sessionTtlSeconds,
    cacheTtlSeconds: env.cacheTtlSeconds,
  });
  const rateLimits = createRateLimits(limiter);
  const requireAuth = createRequireAuth(services.auth, cookie);
  const controllers = createControllers({ env, services, requireAuth, cookie, rateLimits });

  return { env, logger, services, controllers, rateLimits };
}

/**
 * 이 서버의 조립 하나 — 첫 요청 때 만듭니다.
 * 개발 서버는 파일을 고칠 때마다 이 모듈을 다시 읽어 조립도 새로 하지만(고친 코드가 바로 쓰이게),
 * memory 모드의 데이터 · 세션과 임시 비밀값은 globalThis에 두어 그대로 남깁니다(고칠 때마다 로그아웃되지 않게).
 * DB · Redis 연결도 infra가 globalThis에 하나만 둡니다.
 */
const globalForApp = globalThis as unknown as {
  ozMemory?: { database: MemoryDatabase; keyValue: MemoryKeyValue };
  ozTemporarySecret?: string;
};

function temporarySecret(): string {
  globalForApp.ozTemporarySecret ??= randomBytes(32).toString("hex");
  return globalForApp.ozTemporarySecret;
}

let current: Container | null = null;

export function appContainer(): Container {
  if (current) return current;
  const memory = serverEnv.database
    ? undefined
    : (globalForApp.ozMemory ??= { database: seedMemoryDatabase(), keyValue: createMemoryKeyValue() });
  current = createContainer(serverEnv, {
    logger: appLogger,
    memoryDatabase: memory?.database,
    memoryKeyValue: serverEnv.redisUrl ? undefined : (memory?.keyValue ?? createMemoryKeyValue()),
  });
  return current;
}

/** 서버 로그 — 운영은 JSON 한 줄, 개발은 사람이 읽는 줄 */
export const appLogger: Logger = createLogger(serverEnv.production ? "json" : "pretty");

/** 첫 요청 때 한 번 — 모드와 쓸 수 없는 키 이름(값은 찍지 않음) */
export function reportEnv(env: ServerEnv & { problems?: readonly string[] }, logger: Logger): void {
  if (env.ready) {
    const where = env.production ? "운영" : "개발";
    logger.info(`[${where}] ${env.mode} 모드 — 세션 · 캐시 ${env.redisUrl ? "Redis" : "서버 메모리"}`);
  } else {
    // 운영인데 쓸 수 없는 키가 있음 — 조립하지 않고 /api가 503(memory 모드로 켜지지 않음)
    logger.warn("[운영] 쓸 수 없는 환경 변수가 있어 /api가 503으로 답합니다 — 키를 넣고 다시 배포하세요");
  }
  for (const group of env.missing) {
    logger.warn(`비어 있는 환경 변수 ${group.keys.join(" · ")} — ${group.whenMissing} (${group.guide})`);
  }
  for (const problem of env.problems ?? []) logger.warn(`환경 변수 형식 — ${problem}`);
}
