import { defineModel } from "@/shared/data/model";
import { text } from "@/shared/lib/fields";
import { newestFirst } from "@/shared/lib/sort";
import type { Entity } from "./entity";

/** 글 — JSONPlaceholder의 posts(userId · id · title · body)에 만든 때(createdAt)를 더함 */
export interface PostInput {
  title: string;
  body: string;
}

export interface Post extends Entity, PostInput {}

/** GET /api/posts?userId= */
export type PostFilter = Partial<Pick<Post, "userId">>;

export const postModel = defineModel<Post, PostInput>({
  fields: {
    title: text("제목", 100),
    body: text("본문", 10000),
  },
  editable: ["title", "body"],
  order: newestFirst,
});
