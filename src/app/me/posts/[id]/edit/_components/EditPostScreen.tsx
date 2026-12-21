"use client";

import { useParams, useRouter } from "next/navigation";
import { useCurrentUser } from "@/features/auth";
import { PostForm, usePost, usePostMutations } from "@/features/posts";
import { can, type Post, type PostInput } from "@/models";
import { NotFoundView } from "@/app/_components/NotFoundView";
import { paths } from "@/shared/config/paths";
import { AsyncContent, Page } from "@/shared/ui";

/** /me/posts/[id]/edit — 쓴 사람만 고치고 지움 */
export function EditPostScreen() {
  const { id } = useParams<{ id: string }>();
  const post = usePost(Number(id));

  return (
    <AsyncContent state={post} empty={<NotFoundView />}>
      {(item) => <EditForm post={item} />}
    </AsyncContent>
  );
}

function EditForm({ post }: { post: Post }) {
  const router = useRouter();
  const user = useCurrentUser();
  const { update, remove, saving, error } = usePostMutations();

  // 남의 글은 고치기 화면을 보이지 않음 — 막는 것은 서버의 services(같은 can, 어기면 403)
  if (!user || !can.updatePost(user, post)) return <NotFoundView />;

  async function handleSubmit(input: PostInput) {
    const updated = await update(post.id, input);
    if (updated) router.push(paths.post(updated.id));
  }

  async function handleDelete() {
    if (!window.confirm("이 글과 댓글을 지울까요? 되돌릴 수 없습니다.")) return;
    if (await remove(post.id)) router.push(paths.me());
  }

  return (
    <Page title="글 고치기" back={{ href: paths.post(post.id), label: "글로 돌아가기" }}>
      <PostForm
        key={post.id}
        initial={{ title: post.title, body: post.body }}
        submitLabel="저장"
        pending={saving}
        error={error}
        onSubmit={handleSubmit}
        onDelete={handleDelete}
      />
    </Page>
  );
}
