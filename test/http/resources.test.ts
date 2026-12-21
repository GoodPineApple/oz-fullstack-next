// 댓글 · 앨범 · 사진 · 사람 — 주소 · 상태 코드 · 권한(src/models/policies.ts를 services가 씀)
import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { closeDatabase } from "@/server/infra/database";
import { ACCOUNTS, createTestApp } from "../support/app";

after(closeDatabase);

const ids = (items: { id: number }[]) => items.map((item) => item.id);

describe("댓글", () => {
  test("글의 댓글은 먼저 쓴 것이 위, 없는 글은 404", async () => {
    const app = await createTestApp();
    const list = await app.request("GET", "/api/posts/4/comments");
    assert.equal(list.status, 200);
    assert.deepEqual(ids(list.body.data), [3, 4]);
    assert.deepEqual(Object.keys(list.body.data[0]).sort(), ["body", "createdAt", "id", "postId", "updatedAt", "userId"]);
    assert.equal((await app.request("GET", "/api/posts/999/comments")).status, 404);
  });

  test("쓰기 201(글 번호는 주소에서) · 고치기는 쓴 사람만 · 지우기는 쓴 사람 · 글쓴이 · 관리자", async () => {
    const app = await createTestApp();
    const sea = app.client();
    await sea.login(ACCOUNTS.sea.email, ACCOUNTS.sea.password);

    const created = await sea.post("/api/posts/2/comments", { body: "좋은 글이네요", postId: 4 });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.postId, 2);
    assert.equal(created.body.data.userId, ACCOUNTS.sea.id);
    assert.equal((await sea.post("/api/posts/999/comments", { body: "없는 글" })).status, 404);

    const edited = await sea.patch(`/api/comments/${created.body.data.id}`, { body: "고친 댓글" });
    assert.equal(edited.status, 200);
    assert.equal(edited.body.data.body, "고친 댓글");
    const othersEdit = await sea.patch("/api/comments/1", { body: "남의 댓글" });
    assert.equal(othersEdit.status, 403);
    assert.equal(othersEdit.body.error.message, "내 댓글만 고칠 수 있습니다");

    // 댓글 1은 오즈(관리자)가 글 2(김하늘)에 쓴 것 — 이바다는 못 지우고, 글쓴이 김하늘은 지움
    const denied = await sea.delete("/api/comments/1");
    assert.equal(denied.status, 403);
    assert.equal(denied.body.error.message, "댓글 쓴 사람 · 글쓴이 · 관리자만 지울 수 있습니다");
    const sky = app.client();
    await sky.login(ACCOUNTS.sky.email, ACCOUNTS.sky.password);
    assert.equal((await sky.delete("/api/comments/1")).status, 204);
    assert.equal((await app.request("GET", "/api/comments/1")).status, 404);
  });
});

describe("앨범 · 사진", () => {
  test("앨범 목록 · 하나 · 사진(먼저 올린 것이 위), ?userId=", async () => {
    const app = await createTestApp();
    assert.deepEqual(ids((await app.request("GET", "/api/albums")).body.data), [2, 1]);
    assert.deepEqual(ids((await app.request("GET", "/api/albums?userId=2")).body.data), [1]);
    assert.equal((await app.request("GET", "/api/albums/1")).body.data.title, "산책길");
    const photos = await app.request("GET", "/api/albums/2/photos");
    assert.deepEqual(ids(photos.body.data), [3, 4, 5]);
    assert.deepEqual(Object.keys(photos.body.data[0]).sort(), ["albumId", "createdAt", "id", "title", "updatedAt", "url", "userId"]);
    assert.equal((await app.request("GET", "/api/albums/999/photos")).status, 404);
    assert.equal((await app.request("GET", "/api/photos/1")).body.data.url, "https://picsum.photos/id/1025/600/400");
  });

  test("사진은 앨범 주인만 더함 · 주소는 https만", async () => {
    const app = await createTestApp();
    const sky = app.client();
    await sky.login(ACCOUNTS.sky.email, ACCOUNTS.sky.password);

    const added = await sky.post("/api/albums/1/photos", { title: "바다", url: "https://picsum.photos/id/1011/600/400" });
    assert.equal(added.status, 201);
    assert.equal(added.body.data.albumId, 1);
    assert.equal(added.body.data.userId, ACCOUNTS.sky.id);

    const othersAlbum = await sky.post("/api/albums/2/photos", { title: "남의 앨범", url: "https://picsum.photos/id/1011/600/400" });
    assert.equal(othersAlbum.status, 403);
    assert.equal(othersAlbum.body.error.message, "내 앨범에만 사진을 더할 수 있습니다");

    const http = await sky.post("/api/albums/1/photos", { title: "http", url: "http://example.com/a.jpg" });
    assert.equal(http.status, 400);
    assert.ok(http.body.error.fields.url);
    const script = await sky.post("/api/albums/1/photos", { title: "js", url: "javascript:alert(1)" });
    assert.equal(script.status, 400);

    const renamed = await sky.patch(`/api/photos/${added.body.data.id}`, { title: "푸른 바다" });
    assert.equal(renamed.body.data.title, "푸른 바다");
    assert.equal((await sky.patch("/api/photos/3", { title: "남의 사진" })).status, 403);
  });

  test("앨범 고치기는 만든 사람 · 지우기는 만든 사람 · 관리자, 앨범을 지우면 사진도", async () => {
    const app = await createTestApp();
    const sea = app.client();
    await sea.login(ACCOUNTS.sea.email, ACCOUNTS.sea.password);
    const created = await sea.post("/api/albums", { title: "내 앨범" });
    assert.equal(created.status, 201);
    assert.equal((await sea.patch(`/api/albums/${created.body.data.id}`, { title: "새 이름" })).body.data.title, "새 이름");

    const denied = await sea.patch("/api/albums/1", { title: "남의 앨범" });
    assert.equal(denied.status, 403);
    assert.equal(denied.body.error.message, "내 앨범만 고칠 수 있습니다");
    const deniedDelete = await sea.delete("/api/albums/1");
    assert.equal(deniedDelete.status, 403);
    assert.equal(deniedDelete.body.error.message, "만든 사람이나 관리자만 지울 수 있습니다");

    const admin = app.client();
    await admin.login(ACCOUNTS.admin.email, ACCOUNTS.admin.password);
    assert.equal((await admin.delete("/api/albums/1")).status, 204);
    assert.equal((await app.request("GET", "/api/albums/1")).status, 404);
    assert.equal((await app.request("GET", "/api/photos/1")).status, 404);
    assert.equal((await app.request("GET", "/api/photos/2")).status, 404);
    assert.equal((await app.request("GET", "/api/photos/3")).status, 200);
  });

  test("사진 지우기는 올린 사람 · 관리자", async () => {
    const app = await createTestApp();
    const sea = app.client();
    await sea.login(ACCOUNTS.sea.email, ACCOUNTS.sea.password);
    const denied = await sea.delete("/api/photos/1");
    assert.equal(denied.status, 403);
    assert.equal(denied.body.error.message, "올린 사람이나 관리자만 지울 수 있습니다");
    const sky = app.client();
    await sky.login(ACCOUNTS.sky.email, ACCOUNTS.sky.password);
    assert.equal((await sky.delete("/api/photos/1")).status, 204);
    assert.deepEqual(ids((await app.request("GET", "/api/albums/1/photos")).body.data), [2]);
  });
});

describe("사람", () => {
  test("공개 목록 · 하나에는 이메일 · 역할 · 해시가 없음", async () => {
    const app = await createTestApp();
    const list = await app.request("GET", "/api/users");
    assert.equal(list.status, 200);
    assert.equal(list.body.data.length, 3);
    for (const user of list.body.data) assert.deepEqual(Object.keys(user).sort(), ["id", "name", "username"]);
    assert.deepEqual((await app.request("GET", "/api/users/2")).body.data, { id: 2, name: "김하늘", username: "sky" });
    assert.equal((await app.request("GET", "/api/users/999")).status, 404);
  });

  test("이름 고치기는 나만", async () => {
    const app = await createTestApp();
    const sky = app.client();
    await sky.login(ACCOUNTS.sky.email, ACCOUNTS.sky.password);
    const updated = await sky.patch("/api/users/2", { name: "김구름" });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.name, "김구름");
    assert.equal((await sky.get("/api/auth/me")).body.data.name, "김구름");
    const denied = await sky.patch("/api/users/1", { name: "남의 이름" });
    assert.equal(denied.status, 403);
    assert.equal(denied.body.error.message, "내 프로필만 고칠 수 있습니다");
  });
});
