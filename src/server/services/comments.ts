import "server-only";
import { forbidden, notFound } from "../lib/httpError";
import { can, type Comment, type CommentInput, type Id } from "../models";
import type { CommentPatch, CommentsRepository, PostsRepository } from "../repositories/contracts";
import type { AuthService, SessionUser } from "./auth";

export interface CommentsService {
  /** 글 하나의 댓글 — 없는 글이면 404 */
  listByPost(postId: Id): Promise<Comment[]>;
  get(id: Id): Promise<Comment>;
  /** 로그인한 사람이 있는 글에 */
  create(user: SessionUser, input: CommentInput): Promise<Comment>;
  update(user: SessionUser, id: Id, patch: CommentPatch): Promise<Comment>;
  remove(user: SessionUser, id: Id): Promise<void>;
}

export function createCommentsService({
  comments,
  posts,
  auth,
}: {
  comments: CommentsRepository;
  posts: PostsRepository;
  auth: AuthService;
}): CommentsService {
  async function findPost(postId: Id) {
    const post = await posts.get(postId);
    if (!post) throw notFound("글을 찾을 수 없습니다");
    return post;
  }

  async function find(id: Id): Promise<Comment> {
    const comment = await comments.get(id);
    if (!comment) throw notFound("댓글을 찾을 수 없습니다");
    return comment;
  }

  return {
    async listByPost(postId) {
      await findPost(postId);
      return comments.list({ postId });
    },

    get: find,

    async create(user, input) {
      await findPost(input.postId);
      return comments.create({ ...input, userId: user.id }, user.id);
    },

    async update(user, id, patch) {
      const comment = await find(id);
      if (!can.updateComment(await auth.actorOf(user), comment)) throw forbidden("내 댓글만 고칠 수 있습니다");
      const updated = await comments.update(id, patch, user.id);
      if (!updated) throw notFound("댓글을 찾을 수 없습니다");
      return updated;
    },

    async remove(user, id) {
      const comment = await find(id);
      const post = await posts.get(comment.postId);
      if (!can.deleteComment(await auth.actorOf(user), comment, post)) {
        throw forbidden("댓글 쓴 사람 · 글쓴이 · 관리자만 지울 수 있습니다");
      }
      await comments.remove(id);
    },
  };
}
