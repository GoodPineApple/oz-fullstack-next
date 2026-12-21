import "server-only";
import type { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { Role } from "@/models";

/**
 * 표 한 행의 모양 — Model<읽을 때의 모양, create에 주는 모양>(DAY 52와 같은 꼴).
 * CreationOptional은 create에서 빼도 되는 칸(번호 · 만든 때는 MySQL · Sequelize가 채움)
 */
interface Audit {
  createdBy: number | null;
  updatedBy: number | null;
  createdAt: CreationOptional<Date>;
  updatedAt: CreationOptional<Date>;
}

export interface UserModel extends Model<InferAttributes<UserModel>, InferCreationAttributes<UserModel>>, Audit {
  id: CreationOptional<number>;
  email: string;
  passwordHash: string;
  name: string;
  username: string;
  role: CreationOptional<Role>;
}

export interface PostModel extends Model<InferAttributes<PostModel>, InferCreationAttributes<PostModel>>, Audit {
  id: CreationOptional<number>;
  userId: number;
  title: string;
  body: string;
}

export interface CommentModel extends Model<InferAttributes<CommentModel>, InferCreationAttributes<CommentModel>>, Audit {
  id: CreationOptional<number>;
  postId: number;
  userId: number;
  body: string;
}

export interface AlbumModel extends Model<InferAttributes<AlbumModel>, InferCreationAttributes<AlbumModel>>, Audit {
  id: CreationOptional<number>;
  userId: number;
  title: string;
}

export interface PhotoModel extends Model<InferAttributes<PhotoModel>, InferCreationAttributes<PhotoModel>>, Audit {
  id: CreationOptional<number>;
  albumId: number;
  userId: number;
  title: string;
  url: string;
}
