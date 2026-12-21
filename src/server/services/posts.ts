import "server-only";
import type { Cache } from "../infra/ports";
import { forbidden, notFound } from "../lib/httpError";
import { can, type Id, type Post, type PostFilter, type PostInput } from "../models";
import type { CommentsRepository, PostPatch, PostsRepository } from "../repositories/contracts";
import type { AuthService, SessionUser } from "./auth";

export interface PostsService {
  list(filter?: PostFilter): Promise<Post[]>;
  get(id: Id): Promise<Post>;
  create(user: SessionUser, input: PostInput): Promise<Post>;
  update(user: SessionUser, id: Id, patch: PostPatch): Promise<Post>;
  /** 글을 지우면 댓글도 함께 */
  remove(user: SessionUser, id: Id): Promise<void>;
}

export interface PostsServiceDeps {
  posts: PostsRepository;
  comments: CommentsRepository;
  auth: AuthService;
  cache: Cache;
  cacheTtlSeconds: number;
}

/**
 * 캐시(DAY 59 · 60) — 글 하나(posts:번호)와 전체 목록(posts:list)만. 읽을 때 캐시 → 없으면 저장소 → 캐시에 둠,
 * 쓰기 · 고치기 · 지우기 뒤에는 그 키를 지움(무효화). 사람별 목록(?userId=)은 두지 않음 — 지울 키가 많아지므로
 */
const LIST_KEY = "posts:list";
const itemKey = (id: Id) => `posts:${id}`;

export function createPostsService({ posts, comments, auth, cache, cacheTtlSeconds }: PostsServiceDeps): PostsService {
  async function find(id: Id): Promise<Post> {
    const post = await posts.get(id);
    if (!post) throw notFound("글을 찾을 수 없습니다");
    return post;
  }

  return {
    async list(filter = {}) {
      if (filter.userId !== undefined) return posts.list(filter);
      const cached = await cache.get<Post[]>(LIST_KEY);
      if (cached) return cached;
      const list = await posts.list();
      await cache.set(LIST_KEY, list, cacheTtlSeconds);
      return list;
    },

    async get(id) {
      const cached = await cache.get<Post>(itemKey(id));
      if (cached) return cached;
      const post = await find(id);
      await cache.set(itemKey(id), post, cacheTtlSeconds);
      return post;
    },

    async create(user, input) {
      const post = await posts.create({ ...input, userId: user.id }, user.id);
      await cache.del(LIST_KEY);
      return post;
    },

    async update(user, id, patch) {
      const post = await find(id);
      if (!can.updatePost(await auth.actorOf(user), post)) throw forbidden("내 글만 고칠 수 있습니다");
      const updated = await posts.update(id, patch, user.id);
      if (!updated) throw notFound("글을 찾을 수 없습니다");
      await cache.del(itemKey(id), LIST_KEY);
      return updated;
    },

    async remove(user, id) {
      const post = await find(id);
      if (!can.deletePost(await auth.actorOf(user), post)) throw forbidden("쓴 사람이나 관리자만 지울 수 있습니다");
      // 댓글 먼저 — MySQL은 표의 ON DELETE CASCADE도 받쳐 줌(memory 모드에는 없어서 여기서 차례로)
      await comments.removeByPost(id);
      await posts.remove(id);
      await cache.del(itemKey(id), LIST_KEY);
    },
  };
}
