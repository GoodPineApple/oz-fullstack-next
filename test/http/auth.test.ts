// 가입 · 로그인 · 내 정보 · 로그아웃 — 쿠키(httpOnly)와 세션 저장소(DAY 55 · 60)
import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { closeDatabase } from "@/server/infra/database";
import { ACCOUNTS, createTestApp } from "../support/app";

after(closeDatabase);

const NEW_USER = { name: "새 사람", email: "New@Example.com", password: "new12345" };

describe("가입", () => {
  test("201 · 나(이메일 · 역할)를 돌려주고, 로그인시키지는 않음", async () => {
    const app = await createTestApp();
    const client = app.client();
    const response = await client.post("/api/auth/signup", NEW_USER);
    assert.equal(response.status, 201);
    assert.deepEqual(
      { name: response.body.data.name, username: response.body.data.username, email: response.body.data.email, role: response.body.data.role },
      { name: "새 사람", username: "new", email: "new@example.com", role: "user" },
    );
    assert.equal(typeof response.body.data.id, "number");
    assert.equal(response.body.data.passwordHash, undefined);
    assert.equal(response.headers.get("set-cookie"), null);
    assert.equal((await client.get("/api/auth/me")).status, 401);
  });

  test("같은 이메일(대소문자만 다름)은 409", async () => {
    const app = await createTestApp();
    const response = await app.request("POST", "/api/auth/signup", { body: { ...NEW_USER, email: "SKY@example.com" } });
    assert.equal(response.status, 409);
    assert.equal(response.body.error.message, "이미 있는 email입니다");
  });

  test("입력이 틀리면 400 · 필드마다 까닭(fields)", async () => {
    const app = await createTestApp();
    const response = await app.request("POST", "/api/auth/signup", { body: { name: "", email: "no-at", password: "short" } });
    assert.equal(response.status, 400);
    assert.deepEqual(Object.keys(response.body.error.fields).sort(), ["email", "name", "password"]);
    assert.equal(typeof response.body.error.message, "string");
  });
});

describe("로그인", () => {
  test("200 · httpOnly 쿠키, 본문에는 토큰이 없음", async () => {
    const app = await createTestApp();
    const response = await app.request("POST", "/api/auth/login", { body: { email: ACCOUNTS.sky.email, password: ACCOUNTS.sky.password } });
    assert.equal(response.status, 200);
    assert.equal(response.body.data.email, ACCOUNTS.sky.email);
    assert.equal(response.body.data.role, "user");
    assert.doesNotMatch(response.text, /token|eyJ/);
    const cookie = response.headers.get("set-cookie") ?? "";
    assert.match(cookie, /^oz_fullstack_next_session=[^;]+; Path=\/; HttpOnly; SameSite=Lax; Max-Age=3600$/);
    assert.doesNotMatch(cookie, /Secure/); // 개발(http://localhost)에서는 Secure를 붙이지 않음
  });

  test("틀린 비밀번호와 없는 이메일은 같은 401 문장", async () => {
    const app = await createTestApp();
    const wrong = await app.request("POST", "/api/auth/login", { body: { email: ACCOUNTS.sky.email, password: "wrong-pass" } });
    const nobody = await app.request("POST", "/api/auth/login", { body: { email: "nobody@example.com", password: "wrong-pass" } });
    assert.equal(wrong.status, 401);
    assert.equal(nobody.status, 401);
    assert.equal(wrong.body.error.message, "이메일 또는 비밀번호가 맞지 않습니다");
    assert.equal(nobody.body.error.message, wrong.body.error.message);
  });

  test("GET /api/auth/me — 로그인한 나", async () => {
    const app = await createTestApp();
    const client = app.client();
    await client.login(ACCOUNTS.admin.email, ACCOUNTS.admin.password);
    const response = await client.get("/api/auth/me");
    assert.equal(response.status, 200);
    assert.deepEqual(response.body.data, { id: 1, name: "오즈", username: "demo", email: "demo@example.com", role: "admin" });
  });
});

describe("로그아웃 · 401", () => {
  test("로그아웃하면 204 · 쿠키를 지우고, 같은 토큰을 다시 보내도 401(세션 키가 없음)", async () => {
    const app = await createTestApp();
    const client = app.client();
    await client.login(ACCOUNTS.sky.email, ACCOUNTS.sky.password);
    const saved = client.cookie;
    assert.ok(saved);

    const logout = await client.post("/api/auth/logout");
    assert.equal(logout.status, 204);
    assert.match(logout.headers.get("set-cookie") ?? "", /Max-Age=0/);
    assert.equal(client.cookie, null);

    // 지워진 쿠키를 다시 붙여 보냄 — JWT 서명은 아직 맞지만 세션 저장소에 sid가 없음(DAY 60 37장)
    const replay = await app.request("GET", "/api/auth/me", { headers: { cookie: saved } });
    assert.equal(replay.status, 401);
    assert.equal(replay.body.error.message, "로그인 세션이 없습니다. 다시 로그인하세요");
    assert.match(replay.headers.get("set-cookie") ?? "", /Max-Age=0/); // 쓸 수 없는 쿠키는 지우라고 함
  });

  test("쿠키가 없으면 「로그인이 필요합니다」, 망가진 토큰은 「토큰이 올바르지 않습니다」", async () => {
    const app = await createTestApp();
    const none = await app.request("GET", "/api/auth/me");
    assert.equal(none.status, 401);
    assert.equal(none.body.error.message, "로그인이 필요합니다");
    assert.equal(none.headers.get("set-cookie"), null);

    const broken = await app.request("GET", "/api/auth/me", { headers: { cookie: "oz_fullstack_next_session=abc.def.ghi" } });
    assert.equal(broken.status, 401);
    assert.equal(broken.body.error.message, "토큰이 올바르지 않습니다");
  });

  test("다른 비밀값으로 서명한 토큰은 401", async () => {
    const first = await createTestApp({ env: { JWT_SECRET: "first-secret" } });
    const second = await createTestApp({ env: { JWT_SECRET: "second-secret" } });
    const client = first.client();
    await client.login(ACCOUNTS.sky.email, ACCOUNTS.sky.password);
    const response = await second.request("GET", "/api/auth/me", { headers: { cookie: client.cookie ?? "" } });
    assert.equal(response.status, 401);
    assert.equal(response.body.error.message, "토큰이 올바르지 않습니다");
  });
});
