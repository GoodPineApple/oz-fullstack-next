"use client";

import { useRouter } from "next/navigation";
import { PostForm, usePostMutations } from "@/features/posts";
import type { PostInput } from "@/models";
import { paths } from "@/shared/config/paths";
import { Page } from "@/shared/ui";

/** /me/posts/new — 올리면 그 글로 */
export function NewPostScreen() {
  const router = useRouter();
  const { create, saving, error } = usePostMutations();

  async function handleSubmit(input: PostInput) {
    const post = await create(input);
    if (post) router.push(paths.post(post.id));
  }

  return (
    <Page title="새 글" back={{ href: paths.me(), label: "내 공간" }}>
      <PostForm submitLabel="올리기" pending={saving} error={error} onSubmit={handleSubmit} />
    </Page>
  );
}
