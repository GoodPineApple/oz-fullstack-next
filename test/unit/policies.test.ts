// 권한 규칙 — src/models/policies.ts(서버의 services가 막고, 화면은 단추를 보일지만 정함)
import assert from "node:assert/strict";
import { test } from "node:test";
import { can, type Actor, type Album, type Comment, type Photo, type Post } from "@/models";

const at = "2026-12-21T00:00:00.000Z";
const owner: Actor = { id: 2, role: "user" };
const other: Actor = { id: 3, role: "user" };
const admin: Actor = { id: 1, role: "admin" };
const post: Post = { id: 1, userId: 2, title: "글", body: "본문", createdAt: at, updatedAt: at };
const comment: Comment = { id: 1, postId: 1, userId: 3, body: "댓글", createdAt: at, updatedAt: at };
const album: Album = { id: 1, userId: 2, title: "앨범", createdAt: at, updatedAt: at };
const photo: Photo = { id: 1, albumId: 1, userId: 2, title: "사진", url: "https://example.com/a.jpg", createdAt: at, updatedAt: at };

test("글 — 고치기는 쓴 사람, 지우기는 쓴 사람 · 관리자", () => {
  assert.deepEqual([can.updatePost(owner, post), can.updatePost(other, post), can.updatePost(admin, post)], [true, false, false]);
  assert.deepEqual([can.deletePost(owner, post), can.deletePost(other, post), can.deletePost(admin, post)], [true, false, true]);
});

test("댓글 — 고치기는 쓴 사람, 지우기는 쓴 사람 · 글쓴이 · 관리자", () => {
  const stranger: Actor = { id: 9, role: "user" };
  assert.deepEqual([can.updateComment(other, comment), can.updateComment(owner, comment)], [true, false]);
  assert.deepEqual(
    [can.deleteComment(other, comment, post), can.deleteComment(owner, comment, post), can.deleteComment(admin, comment, post), can.deleteComment(stranger, comment, post)],
    [true, true, true, false],
  );
  assert.equal(can.deleteComment(owner, comment, null), false);
});

test("앨범 · 사진 — 더하기 · 고치기는 주인, 지우기는 주인 · 관리자", () => {
  assert.deepEqual([can.updateAlbum(owner, album), can.updateAlbum(admin, album)], [true, false]);
  assert.deepEqual([can.deleteAlbum(owner, album), can.deleteAlbum(other, album), can.deleteAlbum(admin, album)], [true, false, true]);
  assert.deepEqual([can.addPhoto(owner, album), can.addPhoto(admin, album)], [true, false]);
  assert.deepEqual([can.updatePhoto(owner, photo), can.updatePhoto(admin, photo)], [true, false]);
  assert.deepEqual([can.deletePhoto(owner, photo), can.deletePhoto(other, photo), can.deletePhoto(admin, photo)], [true, false, true]);
});

test("프로필 — 나만(관리자도 남의 이름은 못 고침)", () => {
  const user = { id: 2, name: "김하늘", username: "sky" };
  assert.deepEqual([can.updateProfile(owner, user), can.updateProfile(admin, user)], [true, false]);
});
