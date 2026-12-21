// 글 — 목록 · 하나 · 쓰기 · 고치기 · 지우기, 권한(services)과 캐시 무효화, 함께 지우기
import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { closeDatabase } from "@/server/infra/database";
import { ACCOUNTS, createTestApp } from "../support/app";

after(closeDatabase);

describe("글 읽기", () => {
  test("목록은 새것이 앞, 모양은 JSONPlaceholder의 posts + createdAt · updatedAt", async () => {
    const app = await createTestApp();
    const response = await app.request("GET", "/api/posts");
    assert.equal(response.status, 200);
    assert.deepEqual(
      response.body.data.map((post: { id: number }) => post.id),
      [4, 3, 2, 1],
    );
    const post = response.body.data[0];
    assert.deepEqual(Object.keys(post).sort(), ["body", "createdAt", "id", "title", "updatedAt", "userId"]);
    assert.equal(post.title, "오즈 풀스택에 오신 것을 환영합니다");
    assert.equal(post.userId, 1);
    assert.ok(!Number.isNaN(Date.parse(post.createdAt)));
  });

  test("?userId= — 그 사람의 글만, 숫자가 아니면 400 · fields", async () => {
    const app = await createTestApp();
    const mine = await app.request("GET", "/api/posts?userId=1");
    assert.deepEqual(
      mine.body.data.map((post: { userId: number }) => post.userId),
      [1, 1],
    );
    const wrong = await app.request("GET", "/api/posts?userId=abc");
    assert.equal(wrong.status, 400);
    assert.ok(wrong.body.error.fields.userId);
  });

  test("하나 — 없는 번호 · 숫자가 아닌 번호는 404", async () => {
    const app = await createTestApp();
    assert.equal((await app.request("GET", "/api/posts/2")).body.data.title, "첫 글");
    for (const path of ["/api/posts/999", "/api/posts/abc", "/api/posts/0", "/api/posts/1.5"]) {
      const response = await app.request("GET", path);
      assert.equal(response.status, 404, path);
      assert.equal(response.body.error.message, "글을 찾을 수 없습니다");
    }
  });
});

describe("글 쓰기 · 고치기 · 지우기", () => {
  test("로그인하지 않으면 401", async () => {
    const app = await createTestApp();
    const response = await app.request("POST", "/api/posts", { body: { title: "제목", body: "본문" } });
    assert.equal(response.status, 401);
    assert.equal(response.body.error.message, "로그인이 필요합니다");
  });

  test("쓰면 201 · 쓴 사람은 토큰의 사람(본문의 userId는 무시) · 목록 맨 앞(캐시를 지움)", async () => {
    const app = await createTestApp();
    const sky = app.client();
    await sky.login(ACCOUNTS.sky.email, ACCOUNTS.sky.password);
    await sky.get("/api/posts"); // 목록을 캐시에 넣어 둠

    const created = await sky.post("/api/posts", { title: "  새 글  ", body: "본문", userId: 1 });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.userId, ACCOUNTS.sky.id);
    assert.equal(created.body.data.title, "새 글"); // 앞뒤 빈칸은 models 규칙이 다듬음

    const list = await sky.get("/api/posts");
    assert.equal(list.body.data[0].id, created.body.data.id);
    assert.equal(list.body.data.length, 5);
  });

  test("입력 규칙 — 빈 제목 · 너무 긴 제목은 400 · fields", async () => {
    const app = await createTestApp();
    const sky = app.client();
    await sky.login(ACCOUNTS.sky.email, ACCOUNTS.sky.password);
    const empty = await sky.post("/api/posts", { title: "", body: "본문" });
    assert.equal(empty.status, 400);
    assert.equal(empty.body.error.fields.title, "제목은 1~100자로 적어 주세요.");
    const long = await sky.post("/api/posts", { title: "가".repeat(101), body: "본문" });
    assert.equal(long.status, 400);
    assert.ok(long.body.error.fields.title);
    const nothing = await sky.patch("/api/posts/2", {});
    assert.equal(nothing.status, 400);
    assert.equal(nothing.body.error.message, "고칠 내용이 없습니다.");
  });

  test("고치기는 쓴 사람만 — 남의 글은 403, 고치면 하나 · 목록 캐시가 새 값", async () => {
    const app = await createTestApp();
    const sky = app.client();
    await sky.login(ACCOUNTS.sky.email, ACCOUNTS.sky.password);
    await sky.get("/api/posts/2");
    await sky.get("/api/posts");

    const updated = await sky.patch("/api/posts/2", { title: "고친 제목" });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.title, "고친 제목");
    assert.equal(updated.body.data.body, "JSONPlaceholder의 posts처럼 글마다 쓴 사람(userId)이 있습니다.");
    assert.equal((await sky.get("/api/posts/2")).body.data.title, "고친 제목");
    assert.equal((await sky.get("/api/posts")).body.data.find((post: { id: number }) => post.id === 2).title, "고친 제목");

    const others = await sky.patch("/api/posts/3", { title: "남의 글" });
    assert.equal(others.status, 403);
    assert.equal(others.body.error.message, "내 글만 고칠 수 있습니다");

    const missing = await sky.patch("/api/posts/999", { title: "없음" });
    assert.equal(missing.status, 404);
  });

  test("지우기는 쓴 사람 · 관리자 — 남은 403, 관리자는 남의 글도 지움, 댓글도 함께 사라짐", async () => {
    const app = await createTestApp();
    const sea = app.client();
    await sea.login(ACCOUNTS.sea.email, ACCOUNTS.sea.password);
    const denied = await sea.delete("/api/posts/2");
    assert.equal(denied.status, 403);
    assert.equal(denied.body.error.message, "쓴 사람이나 관리자만 지울 수 있습니다");

    // 글 2(김하늘)에는 댓글 1이 달려 있음
    assert.equal((await app.request("GET", "/api/comments/1")).status, 200);
    const admin = app.client();
    await admin.login(ACCOUNTS.admin.email, ACCOUNTS.admin.password);
    const removed = await admin.delete("/api/posts/2");
    assert.equal(removed.status, 204);
    assert.equal(removed.text, "");
    assert.equal((await app.request("GET", "/api/posts/2")).status, 404);
    assert.equal((await app.request("GET", "/api/comments/1")).status, 404);
    assert.equal((await app.request("GET", "/api/posts")).body.data.length, 3);
  });
});
