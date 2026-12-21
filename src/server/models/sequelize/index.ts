import "server-only";
import { DataTypes, type Sequelize } from "sequelize";
import { albumModel, commentModel, photoModel, postModel, ROLES, signUpFields, USERNAME_MAX_LENGTH } from "@/models";
import type { AlbumModel, CommentModel, PhotoModel, PostModel, UserModel } from "./types";

/**
 * Sequelize 모델 정의 — 표 다섯(db/schema.sql)을 모델로(DAY 52~53).
 * 표를 만드는 것은 schema.sql이고(sync를 쓰지 않음), 여기는 그 표의 열을 그대로 적습니다.
 *   underscored : 모델의 userId · createdAt ↔ 표의 user_id · created_at
 *   생성 · 수정 기록 열 넷(created_at · created_by · updated_at · updated_by) — DAY 45의 모델 규칙
 * 글자 수는 src/models의 규칙에서 그대로 가져옴(npm run check:seed가 schema.sql과 비교), 입력 확인은 controllers가 먼저 함.
 */
export function defineModels(sequelize: Sequelize) {
  const common = { underscored: true, timestamps: true } as const;
  const audit = {
    createdBy: { type: DataTypes.INTEGER, allowNull: true },
    updatedBy: { type: DataTypes.INTEGER, allowNull: true },
    createdAt: { type: DataTypes.DATE, allowNull: false },
    updatedAt: { type: DataTypes.DATE, allowNull: false },
  };
  const id = { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true };
  const length = (max: number | undefined) => max ?? 255;

  const User = sequelize.define<UserModel>(
    "User",
    {
      id,
      email: { type: DataTypes.STRING(length(signUpFields.email.maxLength)), allowNull: false, unique: true },
      passwordHash: { type: DataTypes.CHAR(60), allowNull: false },
      name: { type: DataTypes.STRING(length(signUpFields.name.maxLength)), allowNull: false },
      username: { type: DataTypes.STRING(USERNAME_MAX_LENGTH), allowNull: false },
      role: { type: DataTypes.ENUM(...ROLES), allowNull: false, defaultValue: "user" },
      ...audit,
    },
    { tableName: "users", ...common },
  );

  const Post = sequelize.define<PostModel>(
    "Post",
    {
      id,
      userId: { type: DataTypes.INTEGER, allowNull: false },
      title: { type: DataTypes.STRING(length(postModel.fields.title.maxLength)), allowNull: false },
      body: { type: DataTypes.STRING(length(postModel.fields.body.maxLength)), allowNull: false },
      ...audit,
    },
    { tableName: "posts", ...common },
  );

  const Comment = sequelize.define<CommentModel>(
    "Comment",
    {
      id,
      postId: { type: DataTypes.INTEGER, allowNull: false },
      userId: { type: DataTypes.INTEGER, allowNull: false },
      body: { type: DataTypes.STRING(length(commentModel.fields.body.maxLength)), allowNull: false },
      ...audit,
    },
    { tableName: "comments", ...common },
  );

  const Album = sequelize.define<AlbumModel>(
    "Album",
    {
      id,
      userId: { type: DataTypes.INTEGER, allowNull: false },
      title: { type: DataTypes.STRING(length(albumModel.fields.title.maxLength)), allowNull: false },
      ...audit,
    },
    { tableName: "albums", ...common },
  );

  const Photo = sequelize.define<PhotoModel>(
    "Photo",
    {
      id,
      albumId: { type: DataTypes.INTEGER, allowNull: false },
      userId: { type: DataTypes.INTEGER, allowNull: false },
      title: { type: DataTypes.STRING(length(photoModel.fields.title.maxLength)), allowNull: false },
      url: { type: DataTypes.STRING(length(photoModel.fields.url.maxLength)), allowNull: false },
      ...audit,
    },
    { tableName: "photos", ...common },
  );

  // 관계 — 1 : N (글 → 댓글, 앨범 → 사진). 지울 때 함께 지우는 것은 services가 차례로 하고, 표의 ON DELETE CASCADE가 뒤를 받침
  Post.hasMany(Comment, { foreignKey: "postId" });
  Comment.belongsTo(Post, { foreignKey: "postId" });
  Album.hasMany(Photo, { foreignKey: "albumId" });
  Photo.belongsTo(Album, { foreignKey: "albumId" });

  return { User, Post, Comment, Album, Photo };
}

export type Models = ReturnType<typeof defineModels>;
export type * from "./types";
