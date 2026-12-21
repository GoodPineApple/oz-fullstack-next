import { defineModel } from "@/shared/data/model";
import { ref, text } from "@/shared/lib/fields";
import { oldestFirst } from "@/shared/lib/sort";
import type { Entity } from "./entity";

/** 댓글 — JSONPlaceholder의 comments처럼 글(postId)에 달림 */
export interface CommentInput {
  postId: number;
  body: string;
}

export interface Comment extends Entity, CommentInput {}

/** GET /api/posts/:id/comments — 댓글은 글마다 받음 */
export type CommentFilter = Partial<Pick<Comment, "postId">>;

export const commentModel = defineModel<Comment, CommentInput>({
  fields: {
    postId: ref("글"),
    body: text("댓글", 1000),
  },
  editable: ["body"], // 다른 글로 옮기지 않음
  order: oldestFirst,
});
