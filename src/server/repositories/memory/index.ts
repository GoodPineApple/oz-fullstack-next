import "server-only";
import { conflict } from "../../lib/httpError";
import {
  albumModel,
  commentModel,
  photoModel,
  postModel,
  toMe,
  toUser,
  userOrder,
  type Album,
  type AlbumFilter,
  type Comment,
  type CommentFilter,
  type Photo,
  type PhotoFilter,
  type Post,
  type PostFilter,
} from "../../models";
import type {
  AlbumPatch,
  CommentPatch,
  NewAlbum,
  NewComment,
  NewPhoto,
  NewPost,
  PhotoPatch,
  PostPatch,
  Repositories,
  UsersRepository,
} from "../contracts";
import { createTable, type MemoryDatabase } from "./database";
import { createMemoryRepository } from "./table";

export { createTable, type MemoryDatabase } from "./database";

/** memory 구현 다섯 — 같은 MemoryDatabase를 봄. now는 테스트가 시간을 정할 수 있게 */
export function createMemoryRepositories(db: MemoryDatabase, now: () => Date = () => new Date()): Repositories {
  const users: UsersRepository = {
    async list() {
      return db.users.rows.map(toUser).sort(userOrder);
    },
    async get(id) {
      const row = db.users.rows.find((user) => user.id === id);
      return row ? toUser(row) : null;
    },
    async getMe(id) {
      const row = db.users.rows.find((user) => user.id === id);
      return row ? toMe(row) : null;
    },
    async findByEmail(email) {
      const row = db.users.rows.find((user) => user.email === email);
      return row ? { ...row } : null;
    },
    async create(values) {
      // MySQL의 UNIQUE(email)와 같은 일
      if (db.users.rows.some((user) => user.email === values.email)) throw conflict("이미 있는 email입니다");
      const row = { ...values, id: db.users.nextId++ };
      db.users.rows.push(row);
      return toMe(row);
    },
    async update(id, patch) {
      const row = db.users.rows.find((user) => user.id === id);
      if (!row) return null;
      Object.assign(row, patch);
      return toUser(row);
    },
  };

  const comments = createMemoryRepository<Comment, NewComment, CommentPatch, CommentFilter>(db.comments, commentModel.order, now);
  const photos = createMemoryRepository<Photo, NewPhoto, PhotoPatch, PhotoFilter>(db.photos, photoModel.order, now);

  return {
    users,
    posts: createMemoryRepository<Post, NewPost, PostPatch, PostFilter>(db.posts, postModel.order, now),
    albums: createMemoryRepository<Album, NewAlbum, AlbumPatch, AlbumFilter>(db.albums, albumModel.order, now),
    comments: { ...comments, removeByPost: async (postId) => comments.removeWhere((row) => row.postId === postId) },
    photos: { ...photos, removeByAlbum: async (albumId) => photos.removeWhere((row) => row.albumId === albumId) },
  };
}

/** 빈 표 다섯 — 테스트가 예시 데이터 없이 시작할 때 */
export function createEmptyMemoryDatabase(): MemoryDatabase {
  return { users: createTable([]), posts: createTable([]), comments: createTable([]), albums: createTable([]), photos: createTable([]) };
}
