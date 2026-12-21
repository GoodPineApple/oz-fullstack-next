import type { Album, AlbumFilter, AlbumInput } from "@/models/album";
import type { Comment, CommentFilter, CommentInput } from "@/models/comment";
import type { Photo, PhotoFilter, PhotoInput } from "@/models/photo";
import type { Post, PostFilter, PostInput } from "@/models/post";
import type { User } from "@/models/user";
import type { Api } from "../contracts";
import { createHttpAuth } from "./auth";
import { createHttpClient } from "./client";
import { createHttpReadRepository, createHttpRepository, missingParent } from "./repository";

/** 서버의 /api 주소(src/app/api 아래 route.ts들 · 목록은 src/server/docs/openapi.json)를 Api 계약으로 */
export function createHttpApi(base = "/api"): Api {
  const client = createHttpClient(base);
  return {
    auth: createHttpAuth(client),
    users: createHttpReadRepository<User, Record<string, never>>(client, { path: "/users" }),
    posts: createHttpRepository<Post, PostInput, PostFilter>(client, { path: "/posts" }),
    comments: createHttpRepository<Comment, CommentInput, CommentFilter>(client, {
      path: "/comments",
      listUrl: (filter) => (filter?.postId ? `/posts/${filter.postId}/comments` : missingParent("글")),
      createRequest: ({ postId, ...body }) => ({ url: `/posts/${postId}/comments`, body }),
    }),
    albums: createHttpRepository<Album, AlbumInput, AlbumFilter>(client, { path: "/albums" }),
    photos: createHttpRepository<Photo, PhotoInput, PhotoFilter>(client, {
      path: "/photos",
      listUrl: (filter) => (filter?.albumId ? `/albums/${filter.albumId}/photos` : missingParent("앨범")),
      createRequest: ({ albumId, ...body }) => ({ url: `/albums/${albumId}/photos`, body }),
    }),
  };
}
