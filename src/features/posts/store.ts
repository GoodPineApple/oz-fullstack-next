import { api } from "@/api";
import { postModel } from "@/models";
import { createResourceStore } from "@/shared/data/resourceStore";
import { defineStore } from "@/shared/data/storeContext";

/** 글 — 목록(필터마다) · 하나 보기 · 쓰기 · 고치기 · 지우기 */
export const postsStore = defineStore("posts", () => createResourceStore(api.posts, { order: postModel.order }));

/** 이 store를 쓰는 화면을 감쌈 — app/providers.tsx가 한 번 놓음 */
export const PostsProvider = postsStore.Provider;
