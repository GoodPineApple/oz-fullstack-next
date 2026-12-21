import { useResourceList, useResourceMutations } from "@/shared/data/resourceHooks";
import { commentsStore } from "./store";

/** 글 하나의 댓글(GET /posts/:id/comments) */
export function useCommentList(postId: number | undefined) {
  return useResourceList(commentsStore.useStore, { postId }, { enabled: Boolean(postId) });
}

/** 댓글 쓰기 · 지우기 */
export function useCommentMutations() {
  return useResourceMutations(commentsStore.useStore);
}
