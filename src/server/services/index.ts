import "server-only";
import type { Cache, SessionStore } from "../infra/ports";
import type { TokenSigner } from "../lib/token";
import type { Repositories } from "../repositories/contracts";
import { createAlbumsService, type AlbumsService } from "./albums";
import { createAuthService, type AuthService } from "./auth";
import { createCommentsService, type CommentsService } from "./comments";
import { createPhotosService, type PhotosService } from "./photos";
import { createPostsService, type PostsService } from "./posts";
import { createUsersService, type UsersService } from "./users";

export type { AlbumsService } from "./albums";
export type { AuthService, SessionUser } from "./auth";
export type { CommentsService } from "./comments";
export type { PhotosService } from "./photos";
export type { PostsService } from "./posts";
export type { UsersService } from "./users";

/**
 * 업무 규칙 — 권한(src/models/policies.ts의 can) · 함께 지우기 · 캐시 무효화 · 세션.
 * Request · Response · SQL을 모릅니다(npm run check가 next · sequelize · redis import를 막음).
 * 저장소 · 세션 저장소 · 캐시는 계약(포트)만 받습니다 — 어떤 구현인지는 container.ts가 정함.
 */
export interface Services {
  auth: AuthService;
  users: UsersService;
  posts: PostsService;
  comments: CommentsService;
  albums: AlbumsService;
  photos: PhotosService;
}

export interface ServicesDeps {
  repositories: Repositories;
  sessions: SessionStore;
  cache: Cache;
  tokens: TokenSigner;
  sessionTtlSeconds: number;
  cacheTtlSeconds: number;
}

export function createServices({ repositories, sessions, cache, tokens, sessionTtlSeconds, cacheTtlSeconds }: ServicesDeps): Services {
  const auth = createAuthService({ users: repositories.users, sessions, tokens, sessionTtlSeconds });
  return {
    auth,
    users: createUsersService({ users: repositories.users, auth }),
    posts: createPostsService({ posts: repositories.posts, comments: repositories.comments, auth, cache, cacheTtlSeconds }),
    comments: createCommentsService({ comments: repositories.comments, posts: repositories.posts, auth }),
    albums: createAlbumsService({ albums: repositories.albums, photos: repositories.photos, auth }),
    photos: createPhotosService({ photos: repositories.photos, albums: repositories.albums, auth }),
  };
}
