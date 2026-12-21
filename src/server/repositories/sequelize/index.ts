import "server-only";
import { UniqueConstraintError, type Sequelize } from "sequelize";
import { conflict } from "../../lib/httpError";
import {
  toMe,
  toUser,
  userOrder,
  type Album,
  type AlbumFilter,
  type Comment,
  type CommentFilter,
  type Me,
  type Photo,
  type PhotoFilter,
  type Post,
  type PostFilter,
  type UserRecord,
} from "../../models";
import { defineModels, type AlbumModel, type CommentModel, type PhotoModel, type PostModel, type UserModel } from "../../models/sequelize";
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
import { createSequelizeRepository } from "./table";

/** 행의 만든 때 · 고친 때 → ISO 글자 */
const dates = (row: { createdAt: Date; updatedAt: Date }) => ({
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

const toRecord = (row: UserModel): UserRecord => ({
  id: row.id,
  name: row.name,
  username: row.username,
  email: row.email,
  role: row.role,
  passwordHash: row.passwordHash,
});
const toPost = (row: PostModel): Post => ({ id: row.id, userId: row.userId, title: row.title, body: row.body, ...dates(row) });
const toComment = (row: CommentModel): Comment => ({ id: row.id, postId: row.postId, userId: row.userId, body: row.body, ...dates(row) });
const toAlbum = (row: AlbumModel): Album => ({ id: row.id, userId: row.userId, title: row.title, ...dates(row) });
const toPhoto = (row: PhotoModel): Photo => ({
  id: row.id,
  albumId: row.albumId,
  userId: row.userId,
  title: row.title,
  url: row.url,
  ...dates(row),
});

// 목록 차례 — models의 order와 같은 뜻(src/shared/lib/sort.ts의 newestFirst · oldestFirst)
const NEWEST_FIRST: [string, string][] = [
  ["createdAt", "DESC"],
  ["id", "DESC"],
];
const OLDEST_FIRST: [string, string][] = [
  ["createdAt", "ASC"],
  ["id", "ASC"],
];

/** sequelize 구현 다섯 — MySQL(TiDB Cloud)의 표 다섯(db/schema.sql) */
export function createSequelizeRepositories(sequelize: Sequelize): Repositories {
  const { User, Post, Comment, Album, Photo } = defineModels(sequelize);

  const users: UsersRepository = {
    async list() {
      // 이름 가나다 차례는 memory 구현과 같게 JavaScript로 정렬(사람 수가 적은 표)
      return (await User.findAll()).map((row) => toUser(toRecord(row))).sort(userOrder);
    },
    async get(id) {
      const row = await User.findByPk(id);
      return row ? toUser(toRecord(row)) : null;
    },
    async getMe(id) {
      const row = await User.findByPk(id);
      return row ? toMe(toRecord(row)) : null;
    },
    async findByEmail(email) {
      const row = await User.findOne({ where: { email } });
      return row ? toRecord(row) : null;
    },
    async create(values): Promise<Me> {
      try {
        const row = await User.create({ ...values, createdBy: null, updatedBy: null });
        await row.reload();
        return toMe(toRecord(row));
      } catch (error) {
        // 두 요청이 같은 이메일로 거의 함께 가입하면 services의 확인을 둘 다 지나칠 수 있음 — 표의 UNIQUE가 막음
        if (error instanceof UniqueConstraintError) throw conflict("이미 있는 email입니다");
        throw error;
      }
    },
    async update(id, patch, actorId) {
      const row = await User.findByPk(id);
      if (!row) return null;
      await row.update({ ...patch, updatedBy: actorId });
      return toUser(toRecord(row));
    },
  };

  const comments = createSequelizeRepository<CommentModel, Comment, NewComment, CommentPatch, CommentFilter>(Comment, toComment, OLDEST_FIRST);
  const photos = createSequelizeRepository<PhotoModel, Photo, NewPhoto, PhotoPatch, PhotoFilter>(Photo, toPhoto, OLDEST_FIRST);

  return {
    users,
    posts: createSequelizeRepository<PostModel, Post, NewPost, PostPatch, PostFilter>(Post, toPost, NEWEST_FIRST),
    albums: createSequelizeRepository<AlbumModel, Album, NewAlbum, AlbumPatch, AlbumFilter>(Album, toAlbum, NEWEST_FIRST),
    comments: { ...comments, removeByPost: (postId) => comments.removeWhere({ postId }) },
    photos: { ...photos, removeByAlbum: (albumId) => photos.removeWhere({ albumId }) },
  };
}
