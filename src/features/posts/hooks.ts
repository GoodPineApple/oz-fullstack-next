import type { PostFilter } from "@/models";
import {
  useResourceItem,
  useResourceList,
  useResourceMutations,
  type ListOptions,
} from "@/shared/data/resourceHooks";
import { postsStore } from "./store";

/** 글 목록 — usePostList({ userId }) 면 그 사람의 글만(GET /posts?userId=) */
export function usePostList(filter?: PostFilter, options?: ListOptions) {
  return useResourceList(postsStore.useStore, filter, options);
}

/** 글 하나 */
export function usePost(id: number | undefined) {
  return useResourceItem(postsStore.useStore, id);
}

/** 글 쓰기 · 고치기 · 지우기 */
export function usePostMutations() {
  return useResourceMutations(postsStore.useStore);
}
