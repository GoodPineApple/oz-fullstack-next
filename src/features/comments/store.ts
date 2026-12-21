import { api } from "@/api";
import { commentModel } from "@/models";
import { createResourceStore } from "@/shared/data/resourceStore";
import { defineStore } from "@/shared/data/storeContext";

/** 댓글 — 글마다 목록(필터 { postId }) */
export const commentsStore = defineStore("comments", () => createResourceStore(api.comments, { order: commentModel.order }));

/** 이 store를 쓰는 화면을 감쌈 — app/providers.tsx가 한 번 놓음 */
export const CommentsProvider = commentsStore.Provider;
