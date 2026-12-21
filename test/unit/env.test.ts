// 서버 환경 변수 읽기 — 모드 · 준비 · 빈 키 · 기본값(src/server/config/env.ts)
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { missingKeyNames, readServerEnv } from "@/server/config/env";

const DB = { DB_HOST: "127.0.0.1", DB_PORT: "4000", DB_NAME: "oz", DB_USER: "oz", DB_PASSWORD: "pw", DB_SSL: "true" };

describe("readServerEnv", () => {
  test("개발 · 키 없음 → memory 모드, 준비됨, 기본값", () => {
    const env = readServerEnv({}, "development");
    assert.equal(env.production, false);
    assert.equal(env.mode, "memory");
    assert.equal(env.ready, true);
    assert.equal(env.database, null);
    assert.equal(env.jwtSecret, null);
    assert.equal(env.redisUrl, null);
    assert.deepEqual([env.appName, env.sessionTtlSeconds, env.cacheTtlSeconds], ["oz-fullstack-next", 3600, 60]);
    assert.deepEqual(
      env.missing.map((group) => group.group),
      ["database", "jwt", "redis"],
    );
  });

  test("운영 · 키 없음 → 준비 안 됨(503), 알림 문장은 운영용", () => {
    const env = readServerEnv({}, "production");
    assert.equal(env.ready, false);
    assert.ok(env.missing.every((group) => group.whenMissing === "/api가 503"));
  });

  test("DB 묶음이 모두 있으면 database 모드 · 하나라도 비면 memory(빈 키만 알림)", () => {
    const full = readServerEnv(DB, "development");
    assert.equal(full.mode, "database");
    assert.deepEqual(full.database, { host: "127.0.0.1", port: 4000, name: "oz", user: "oz", password: "pw", ssl: true });
    const partial = readServerEnv({ ...DB, DB_PASSWORD: " " }, "development");
    assert.equal(partial.mode, "memory");
    assert.deepEqual(missingKeyNames(partial), ["DB_PASSWORD", "JWT_SECRET", "REDIS_URL"]);
  });

  test("운영 · 모든 키 → 준비됨", () => {
    const env = readServerEnv({ ...DB, JWT_SECRET: "s".repeat(32), REDIS_URL: "rediss://default:pw@example.com:6379" }, "production");
    assert.equal(env.ready, true);
    assert.deepEqual(env.missing, []);
    assert.deepEqual(env.problems, []);
  });

  test("형식이 틀린 키 — 그룹 키는 빈 키로, 기본값이 있는 키는 기본값 + problems(값은 담지 않음)", () => {
    const env = readServerEnv({ ...DB, DB_PORT: "port", REDIS_URL: "http://x", APP_NAME: "Oz App", CACHE_TTL_SECONDS: "-1", SESSION_TTL_SECONDS: "10" }, "development");
    assert.deepEqual(missingKeyNames(env), ["DB_PORT", "JWT_SECRET", "REDIS_URL"]);
    assert.deepEqual([env.appName, env.cacheTtlSeconds, env.sessionTtlSeconds], ["oz-fullstack-next", 60, 3600]);
    assert.equal(env.problems.length, 5);
    assert.ok(env.problems.every((problem) => !problem.includes("http://x") && !problem.includes("Oz App")));
  });

  test("JWT_SECRET — 개발은 짧아도 되고, 운영은 32자 이상", () => {
    assert.equal(readServerEnv({ JWT_SECRET: "dev" }, "development").jwtSecret, "dev");
    assert.equal(readServerEnv({ JWT_SECRET: "short" }, "production").jwtSecret, null);
  });

  test("CACHE_TTL_SECONDS=0 → 캐시 끔", () => {
    assert.equal(readServerEnv({ CACHE_TTL_SECONDS: "0" }, "development").cacheTtlSeconds, 0);
  });
});
