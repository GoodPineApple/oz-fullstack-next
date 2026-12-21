// handle.ts가 controller 앞뒤에서 하는 일 — 본문 읽기 · 같은 출처 확인 · 요청 제한 · 없는 주소 · 오류 모양 하나
import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { API_LIMIT, LOGIN_LIMIT } from "@/server/config/constants";
import { closeDatabase } from "@/server/infra/database";
import { ACCOUNTS, ORIGIN, createTestApp } from "../support/app";

after(closeDatabase);

describe("본문 읽기", () => {
  test("32kb를 넘으면 413(한글 10,000자 글은 받음), 깨진 JSON은 400, JSON이 아니면 415", async () => {
    const app = await createTestApp();
    const sky = app.client();
    await sky.login(ACCOUNTS.sky.email, ACCOUNTS.sky.password);

    // 본문 규칙의 끝(10,000자)인 한글 글은 약 30KB — 한도 안이라 만들어짐
    const longest = await sky.request("POST", "/api/posts", { body: { title: "긴 글", body: "가".repeat(10000) } });
    assert.equal(longest.status, 201);

    const big = await sky.request("POST", "/api/posts", { body: { title: "큰 글", body: "가".repeat(11000) } });
    assert.equal(big.status, 413);
    assert.equal(big.body.error.message, "본문이 너무 큽니다");

    const broken = await sky.request("POST", "/api/posts", { body: '{"title": "깨짐",' });
    assert.equal(broken.status, 400);
    assert.equal(broken.body.error.message, "JSON 형식이 올바르지 않습니다");

    const text = await sky.request("POST", "/api/posts", { body: "title=글", headers: { "content-type": "text/plain" } });
    assert.equal(text.status, 415);
    assert.deepEqual(Object.keys(text.body), ["error"]);
  });
});

describe("같은 출처 확인", () => {
  test("프록시 뒤(Host · X-Forwarded-Host가 Origin과 같음)는 통과, Origin이 null이면 403", async () => {
    const app = await createTestApp();
    const body = { email: ACCOUNTS.sky.email, password: ACCOUNTS.sky.password };
    const proxied = { origin: "https://oz.example", host: "localhost:3201", "x-forwarded-host": "oz.example" };
    assert.equal((await app.request("POST", "/api/auth/login", { body, headers: proxied })).status, 200);
    assert.equal((await app.request("POST", "/api/auth/login", { body, headers: { origin: "https://oz.example", host: "oz.example" } })).status, 200);
    const opaque = await app.request("POST", "/api/auth/login", { body, headers: { origin: "null" } });
    assert.equal(opaque.status, 403);
  });

  test("다른 사이트의 Origin · Sec-Fetch-Site: cross-site인 쓰기 요청은 403, 같은 사이트 · Origin 없음(curl)은 통과", async () => {
    const app = await createTestApp();
    const body = { email: ACCOUNTS.sky.email, password: ACCOUNTS.sky.password };
    const cross = await app.request("POST", "/api/auth/login", { body, headers: { origin: "https://evil.example" } });
    assert.equal(cross.status, 403);
    assert.equal(cross.body.error.message, "다른 사이트에서 보낸 요청은 받지 않습니다");
    const fetchSite = await app.request("POST", "/api/auth/login", { body, headers: { "sec-fetch-site": "cross-site" } });
    assert.equal(fetchSite.status, 403);

    assert.equal((await app.request("POST", "/api/auth/login", { body, headers: { origin: ORIGIN, "sec-fetch-site": "same-origin" } })).status, 200);
    assert.equal((await app.request("POST", "/api/auth/login", { body })).status, 200);
    // 읽기(GET)는 다른 사이트에서도 읽을 수 있는 공개 데이터
    assert.equal((await app.request("GET", "/api/posts", { headers: { origin: "https://evil.example" } })).status, 200);
  });
});

describe("요청 제한", () => {
  test(`로그인은 같은 IP에서 실패 ${LOGIN_LIMIT.max}번이면 429(다른 IP는 그대로)`, async () => {
    const app = await createTestApp();
    const wrong = { email: ACCOUNTS.sky.email, password: "wrong-pass" };
    const from = (ip: string) => ({ body: wrong, headers: { "x-forwarded-for": ip } });
    for (let i = 0; i < LOGIN_LIMIT.max; i += 1) assert.equal((await app.request("POST", "/api/auth/login", from("10.0.0.1"))).status, 401);

    const blocked = await app.request("POST", "/api/auth/login", from("10.0.0.1"));
    assert.equal(blocked.status, 429);
    assert.equal(blocked.body.error.message, "로그인 시도가 너무 많습니다. 잠시 뒤 다시 시도하세요");
    assert.ok(Number(blocked.headers.get("retry-after")) > 0);

    const other = await app.request("POST", "/api/auth/login", { body: { email: ACCOUNTS.sky.email, password: ACCOUNTS.sky.password }, headers: { "x-forwarded-for": "10.0.0.2" } });
    assert.equal(other.status, 200);
  });

  test(`/api 전체는 같은 IP에서 ${API_LIMIT.windowSeconds}초에 ${API_LIMIT.max}번까지`, async () => {
    const app = await createTestApp();
    const headers = { "x-forwarded-for": "10.0.0.3" };
    for (let i = 0; i < API_LIMIT.max; i += 1) {
      const response = await app.request("GET", "/api/health", { headers });
      if (response.status !== 200) assert.fail(`${i + 1}번째가 ${response.status}`);
    }
    const blocked = await app.request("GET", "/api/health", { headers });
    assert.equal(blocked.status, 429);
    assert.equal(blocked.body.error.message, "요청이 너무 많습니다. 잠시 뒤 다시 시도하세요");
    assert.ok(Number(blocked.headers.get("retry-after")) > 0);
    assert.equal((await app.request("GET", "/api/health", { headers: { "x-forwarded-for": "10.0.0.4" } })).status, 200);
  });
});

describe("없는 주소 · 오류 모양", () => {
  test("없는 /api 주소는 어느 메서드든 404 「없는 주소입니다」", async () => {
    const app = await createTestApp();
    for (const method of ["GET", "POST", "PUT", "PATCH", "DELETE"]) {
      const response = await app.request(method, "/api/nothing/here");
      assert.equal(response.status, 404, method);
      assert.deepEqual(response.body, { error: { message: "없는 주소입니다" } });
    }
  });
});
