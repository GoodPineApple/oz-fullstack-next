// 환경 변수와 모드 — 개발은 키 없이 memory로 켜지고, 운영에서 키가 비면 /api가 503 + 빈 키 이름
import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { closeDatabase } from "@/server/infra/database";
import { createTestApp, usesDatabase } from "../support/app";

after(closeDatabase);

const ALL_KEYS = ["DB_HOST", "DB_PORT", "DB_NAME", "DB_USER", "DB_PASSWORD", "DB_SSL", "JWT_SECRET", "REDIS_URL"];

describe("개발(키 없이)", () => {
  test("GET /api/health — memory 모드와 비어 있는 키 이름(값은 없음)", async () => {
    const app = await createTestApp({ env: {} });
    const response = await app.request("GET", "/api/health");
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, { data: { status: "ok", mode: "memory", missing: ALL_KEYS } });
  });

  test(`GET /api/health — 지금 시험의 모드(${usesDatabase ? "database" : "memory"})`, async () => {
    const app = await createTestApp();
    const response = await app.request("GET", "/api/health");
    assert.equal(response.body.data.mode, usesDatabase ? "database" : "memory");
  });
});

describe("운영(next build · next start, Vercel)", () => {
  test("키가 비면 /api는 503 + 빈 키 이름, 문서(/api/openapi.json · /docs)는 열림", async () => {
    const app = await createTestApp({ env: {}, nodeEnv: "production" });
    for (const path of ["/api/health", "/api/posts", "/api/auth/me"]) {
      const response = await app.request("GET", path);
      assert.equal(response.status, 503, path);
      assert.equal(response.body.error.message, "서버 설정이 끝나지 않았습니다 — 비어 있는 환경 변수를 넣고 다시 배포하세요");
      assert.deepEqual(response.body.error.missing, ALL_KEYS);
    }
    const login = await app.request("POST", "/api/auth/login", { body: { email: "sky@example.com", password: "sky12345" } });
    assert.equal(login.status, 503);
    assert.equal((await app.request("GET", "/api/openapi.json")).status, 200);
    assert.equal((await app.request("GET", "/docs")).status, 200);
  });

  test("묶음 하나만 비어도 503 — 빈 키만 알림, 형식이 틀린 키도 빈 키로", async () => {
    const app = await createTestApp({
      nodeEnv: "production",
      env: {
        DB_HOST: "gateway01.example.tidbcloud.com",
        DB_PORT: "4000",
        DB_NAME: "oz",
        DB_USER: "user.root",
        DB_PASSWORD: "password",
        DB_SSL: "yes", // true · false만
        JWT_SECRET: "short", // 운영은 32자 이상
        REDIS_URL: "redis://default:password@redis.example.com:6379",
      },
    });
    const response = await app.request("GET", "/api/health");
    assert.equal(response.status, 503);
    assert.deepEqual(response.body.error.missing, ["DB_SSL", "JWT_SECRET"]);
    assert.doesNotMatch(response.text, /password|short|tidbcloud/); // 값은 응답에 넣지 않음
  });
});
